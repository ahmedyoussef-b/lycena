import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().min(3).max(1000).optional(),
});

export async function PATCH(req: Request, { params }: { params: { membershipId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  if (body.action === 'REJECT' && !body.reason) return NextResponse.json({ error: 'REASON_REQUIRED' }, { status: 400 });

  try {
    const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
      const membership = await tx.classMembership.findUnique({ where: { id: params.membershipId }, include: { user: { select: { email: true } } } });
      if (!membership) throw new ServiceError(404, 'MEMBERSHIP_NOT_FOUND');
      await requireClassAdmin(session.user.id, membership.classId);
      if (membership.status !== 'PENDING') throw new ServiceError(409, 'MEMBERSHIP_NOT_PENDING');

      const nextStatus = body.action === 'APPROVE' ? 'ACTIVE' : 'SUSPENDED';
      const updated = await tx.classMembership.update({
        where: { id: membership.id },
        data: {
          status: nextStatus as any,
          approvedAt: body.action === 'APPROVE' ? new Date() : membership.approvedAt,
          rejectedAt: body.action === 'REJECT' ? new Date() : null,
          rejectionReason: body.action === 'REJECT' ? body.reason : null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: session.user.id!,
          action: 'STATUS_CHANGE',
          entityType: 'ClassMembership',
          entityId: membership.id,
          classId: membership.classId,
          before: { status: membership.status },
          after: { status: nextStatus, reason: body.reason ?? null, mode: 'ADMIN_OVERRIDE' },
        },
      });

      await notifyUser({
        userId: membership.userId,
        email: membership.user.email,
        type: body.action === 'APPROVE' ? 'MEMBERSHIP_APPROVED' : 'MEMBERSHIP_REJECTED',
        title: body.action === 'APPROVE' ? 'Adhésion validée' : 'Adhésion refusée',
        body: body.action === 'APPROVE' ? 'Ton inscription a été validée par un administrateur de classe.' : (body.reason ?? 'Ta demande a été refusée.'),
        data: { classId: membership.classId, membershipId: membership.id },
        sendEmail: true,
      }).catch(() => null);

      return updated;
    });
    return NextResponse.json({ item: result });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
