import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';

const schema = z.object({
  scope: z.enum(['CLASS', 'SCHOOL']),
  classId: z.string().optional(),
  schoolId: z.string().optional(),
  nomineeUserId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  if (body.scope === 'CLASS' && !body.classId) return NextResponse.json({ error: 'classId required' }, { status: 400 });
  if (body.scope === 'SCHOOL' && !body.schoolId) return NextResponse.json({ error: 'schoolId required' }, { status: 400 });

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    // TODO: verify requester is admin of the scope (not co-admin) per R-G04
    const role = body.scope === 'CLASS' ? 'CO_ADMIN_CLASS' : 'CO_ADMIN_SCHOOL';
    const created = await tx.roleAssignment.create({
      data: {
        userId: body.nomineeUserId,
        role: role as any,
        scopeType: body.scope as any,
        classId: body.classId ?? null,
        schoolId: body.schoolId ?? null,
        status: 'ACTIVE',
        assignedById: session.user.id!,
      },
    });
    await tx.auditLog.create({
      data: { actorId: session.user.id!, action: 'ROLE_CHANGE', entityType: 'RoleAssignment', entityId: created.id, scopeType: body.scope as any, classId: body.classId ?? null, schoolId: body.schoolId ?? null, after: { role, nomineeUserId: body.nomineeUserId, status: 'ACTIVE' } },
    });
    // TODO notify nominee
    return created;
  });
  return NextResponse.json({ item: result }, { status: 201 });
}
