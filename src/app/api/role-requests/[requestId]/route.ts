import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { transitionRoleRequest } from '@/lib/state-machines/role-request';

const decideSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'CANCEL']),
  decisionReason: z.string().min(3).max(1000).optional(),
});

export async function PATCH(req: Request, { params }: { params: { requestId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = decideSchema.parse(await req.json());

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const rr = await tx.roleRequest.findUnique({ where: { id: params.requestId } });
    if (!rr) throw new Error('NOT_FOUND');

    // TODO: enforce decision permission (admin lycée for ADMIN_CLASS of same school, admin général for ADMIN_SCHOOL)
    // TODO: enforce self-cancel only
    if ((body.action === 'REJECT') && !body.decisionReason) throw new Error('DECISION_REASON_REQUIRED');

    const next = transitionRoleRequest(rr.status as any, body.action);
    const updated = await tx.roleRequest.update({
      where: { id: rr.id },
      data: {
        status: next as any,
        decidedById: session.user.id,
        decidedAt: new Date(),
        decisionReason: body.decisionReason ?? null,
      },
    });

    if (body.action === 'APPROVE') {
      // Create role assignment (R-G01/R-G02/R-G03)
      const roleName = rr.roleType === 'ADMIN_CLASS' ? 'ADMIN_CLASS' : 'ADMIN_SCHOOL';
      await tx.roleAssignment.create({
        data: {
          userId: rr.userId,
          role: roleName as any,
          scopeType: rr.scopeType as any,
          classId: rr.classId,
          schoolId: rr.schoolId,
          status: 'ACTIVE',
          assignedById: session.user.id!,
        },
      });

      // If admin class, also mark class.adminClasseId (denormalized convenience field may exist in future; not in current schema)
    }

    await tx.auditLog.create({
      data: {
        actorId: session.user.id!,
        action: 'ROLE_CHANGE',
        entityType: 'RoleRequest',
        entityId: rr.id,
        scopeType: rr.scopeType as any,
        classId: rr.classId,
        schoolId: rr.schoolId,
        before: { status: rr.status },
        after: { status: next, action: body.action },
      },
    });

    // TODO: notify requester
    return updated;
  });

  return NextResponse.json({ item: result });
}
