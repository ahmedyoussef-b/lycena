import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';
import { notifyUser } from '@/lib/notifications';

const createSchema = z.object({
  roleType: z.enum(['ADMIN_CLASS', 'ADMIN_SCHOOL']),
  classId: z.string().optional(),
  schoolId: z.string().optional(),
  reason: z.string().min(50).max(500),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  // TODO: scope by role (admin lycée sees class requests for his school; admin général sees school requests)
  const items = await prisma.roleRequest.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = createSchema.parse(await req.json());

  // Basic guard (full scope/eligibility checks in service layer)
  if (body.roleType === 'ADMIN_CLASS' && !body.classId) return NextResponse.json({ error: 'classId required' }, { status: 400 });
  if (body.roleType === 'ADMIN_SCHOOL' && !body.schoolId) return NextResponse.json({ error: 'schoolId required' }, { status: 400 });

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const item = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    // R-G06: 1 active request per user/type/scope (also enforced by partial unique index)
    const existing = await tx.roleRequest.findFirst({
      where: {
        userId: session.user.id!,
        roleType: body.roleType,
        classId: body.classId ?? null,
        schoolId: body.schoolId ?? null,
        status: 'PENDING',
      },
    });
    if (existing) throw new Error('ROLE_REQUEST_ALREADY_PENDING');

    // R-G06: 7-day anti-spam after rejection
    const recentReject = await tx.roleRequest.findFirst({
      where: {
        userId: session.user.id!,
        roleType: body.roleType,
        classId: body.classId ?? null,
        schoolId: body.schoolId ?? null,
        status: 'REJECTED',
        updatedAt: { gt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
      },
    });
    if (recentReject) throw new Error('ROLE_REQUEST_COOLDOWN_7_DAYS');

    const created = await tx.roleRequest.create({
      data: {
        userId: session.user.id!,
        roleType: body.roleType,
        scopeType: body.roleType === 'ADMIN_CLASS' ? 'CLASS' : 'SCHOOL',
        classId: body.classId ?? null,
        schoolId: body.schoolId ?? null,
        status: 'PENDING',
        reason: body.reason,
        expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id!,
        action: 'ROLE_CHANGE',
        entityType: 'RoleRequest',
        entityId: created.id,
        scopeType: body.roleType === 'ADMIN_CLASS' ? 'CLASS' : 'SCHOOL',
        classId: body.classId ?? null,
        schoolId: body.schoolId ?? null,
        after: { roleType: body.roleType, status: 'PENDING' },
      },
    });

    return created;
  });

  // notify validators (best effort)
  if (item.roleType === 'ADMIN_CLASS' && item.classId) {
    const cls = await prisma.class.findUnique({ where: { id: item.classId }, select: { schoolId: true } });
    if (cls?.schoolId) {
      const admins = await prisma.roleAssignment.findMany({ where: { schoolId: cls.schoolId, role: { in: ['ADMIN_SCHOOL','CO_ADMIN_SCHOOL'] as any }, status: 'ACTIVE' }, include: { user: true } });
      await Promise.all(admins.map((a) => notifyUser({ userId: a.userId, email: a.user.email, type: 'ROLE_REQUEST_SUBMITTED', title: 'Nouvelle demande admin classe', body: body.reason.slice(0, 200), data: { roleRequestId: item.id, classId: item.classId }, sendEmail: true }).catch(() => null)));
    }
  } else if (item.roleType === 'ADMIN_SCHOOL') {
    const admins = await prisma.user.findMany({ where: { isPlatformAdmin: true } });
    await Promise.all(admins.map((a) => notifyUser({ userId: a.id, email: a.email, type: 'ROLE_REQUEST_SUBMITTED', title: 'Nouvelle demande admin lycée', body: body.reason.slice(0, 200), data: { roleRequestId: item.id, schoolId: item.schoolId }, sendEmail: true }).catch(() => null)));
  }

  return NextResponse.json({ item }, { status: 201 });
}
