import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';
import { transitionRoleRequest } from '@/lib/state-machines/role-request';
import { requirePlatformAdmin, requireSchoolAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({ decisionReason: z.string().max(1000).optional() });

export async function POST(req: Request, { params }: { params: { requestId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json().catch(() => ({})));

  const rr0 = await prisma.roleRequest.findUnique({ where: { id: params.requestId }, include: { class: true } });
  if (!rr0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try {
    if (rr0.roleType === 'ADMIN_CLASS') {
      const schoolId = rr0.schoolId ?? rr0.class?.schoolId;
      if (!schoolId) return NextResponse.json({ error: 'SCOPE_MISSING' }, { status: 400 });
      await requireSchoolAdmin(session.user.id, schoolId);
    } else {
      await requirePlatformAdmin(session.user.id);
    }
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const rr = await tx.roleRequest.findUnique({ where: { id: params.requestId } });
    if (!rr) throw new Error('NOT_FOUND');
    const next = transitionRoleRequest(rr.status as any, 'APPROVE');
    const updated = await tx.roleRequest.update({ where: { id: rr.id }, data: { status: next as any, decidedById: session.user.id, decidedAt: new Date(), decisionReason: body.decisionReason ?? null } });
    await tx.roleAssignment.create({
      data: { userId: rr.userId, role: (rr.roleType === 'ADMIN_CLASS' ? 'ADMIN_CLASS' : 'ADMIN_SCHOOL') as any, scopeType: rr.scopeType as any, classId: rr.classId, schoolId: rr.schoolId ?? rr0.schoolId ?? rr0.class?.schoolId ?? null, status: 'ACTIVE', assignedById: session.user.id! },
    });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'ROLE_CHANGE', entityType: 'RoleRequest', entityId: rr.id, scopeType: rr.scopeType as any, classId: rr.classId, schoolId: rr.schoolId, before: { status: rr.status }, after: { status: next } } });
    return updated;
  });
  const requester = await prisma.user.findUnique({ where: { id: result.userId }, select: { email: true } });
  await notifyUser({ userId: result.userId, email: requester?.email, type: 'ROLE_REQUEST_APPROVED', title: 'Demande de rôle approuvée', body: 'Ta demande de rôle a été approuvée.', data: { roleRequestId: result.id }, sendEmail: true }).catch(() => null);
  return NextResponse.json({ item: result });
}
