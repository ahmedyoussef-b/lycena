import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';
import { notifyUser } from '@/lib/notifications';

export class ServiceError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

export async function requestMembership(params: { userId: string; classId: string; proofText?: string; promoYear?: number }) {
  return withRlsContext({ userId: params.userId }, async (tx) => {
    const existing = await tx.classMembership.findUnique({
      where: { classId_userId: { classId: params.classId, userId: params.userId } },
    });
    if (existing && existing.status === 'ACTIVE') throw new ServiceError(409, 'ALREADY_MEMBER');
    if (existing && existing.status === 'PENDING') throw new ServiceError(409, 'MEMBERSHIP_ALREADY_PENDING');

    // R-G06-like anti-abuse: cooldown after recent rejection (7 days)
    if (existing && existing.status === 'SUSPENDED' && existing.updatedAt > new Date(Date.now() - 7 * 24 * 3600 * 1000)) {
      throw new ServiceError(429, 'MEMBERSHIP_COOLDOWN_7_DAYS');
    }

    const membership = existing
      ? await tx.classMembership.update({
          where: { id: existing.id },
          data: { status: 'PENDING', requestedAt: new Date(), rejectionReason: null, rejectedAt: null, proofText: params.proofText, promoYear: params.promoYear },
        })
      : await tx.classMembership.create({
          data: {
            classId: params.classId,
            userId: params.userId,
            status: 'PENDING',
            proofText: params.proofText,
            promoYear: params.promoYear,
          },
        });

    await tx.auditLog.create({
      data: {
        actorId: params.userId,
        action: 'CREATE',
        entityType: 'ClassMembership',
        entityId: membership.id,
        classId: params.classId,
        after: { status: 'PENDING' },
      },
    });

    const activeMembers = await tx.classMembership.findMany({ where: { classId: params.classId, status: 'ACTIVE' }, include: { user: { select: { email: true } } }, take: 20 });
    await Promise.all(activeMembers.map((m) => notifyUser({ userId: m.userId, email: m.user.email, type: 'MEMBERSHIP_PENDING', title: 'Nouvelle demande d’adhésion', body: 'Un ancien élève demande à rejoindre ta classe.', data: { classId: params.classId, membershipId: membership.id }, sendEmail: false }).catch(() => null)));
    return membership;
  });
}

export async function sponsorMembership(params: {
  sponsorUserId: string;
  targetMembershipId: string;
  decision: 'APPROVE' | 'REJECT';
  comment?: string;
}) {
  return withRlsContext({ userId: params.sponsorUserId }, async (tx) => {
    const target = await tx.classMembership.findUnique({ where: { id: params.targetMembershipId } });
    if (!target) throw new ServiceError(404, 'MEMBERSHIP_NOT_FOUND');
    if (target.status !== 'PENDING') throw new ServiceError(409, 'MEMBERSHIP_NOT_PENDING');
    if (target.userId === params.sponsorUserId) throw new ServiceError(422, 'SELF_SPONSORSHIP_FORBIDDEN');

    const sponsorMembership = await tx.classMembership.findUnique({
      where: { classId_userId: { classId: target.classId, userId: params.sponsorUserId } },
    });
    if (!sponsorMembership || sponsorMembership.status !== 'ACTIVE') {
      throw new ServiceError(403, 'SPONSOR_MUST_BE_ACTIVE_MEMBER');
    }

    const existing = await tx.sponsorship.findUnique({
      where: { targetMembershipId_sponsorUserId: { targetMembershipId: target.id, sponsorUserId: params.sponsorUserId } },
    });
    if (existing) throw new ServiceError(409, 'ALREADY_SPONSORED');

    const sponsorship = await tx.sponsorship.create({
      data: {
        targetMembershipId: target.id,
        sponsorUserId: params.sponsorUserId,
        status: params.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        comment: params.comment,
        decidedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.sponsorUserId,
        action: 'STATUS_CHANGE',
        entityType: 'Sponsorship',
        entityId: sponsorship.id,
        classId: target.classId,
        after: { decision: params.decision, targetMembershipId: target.id },
      },
    });

    // Recompute approvals
    const approvals = await tx.sponsorship.count({ where: { targetMembershipId: target.id, status: 'APPROVED' } });
    const rejections = await tx.sponsorship.count({ where: { targetMembershipId: target.id, status: 'REJECTED' } });

    let membershipStatus: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'LEFT' = target.status;
    const targetUser = await tx.user.findUnique({ where: { id: target.userId }, select: { email: true } });
    if (approvals >= 2) {
      await tx.classMembership.update({ where: { id: target.id }, data: { status: 'ACTIVE', approvedAt: new Date() } });
      membershipStatus = 'ACTIVE';
      await notifyUser({ userId: target.userId, email: targetUser?.email, type: 'MEMBERSHIP_APPROVED', title: 'Adhésion validée', body: 'Ton inscription a été validée par 2 parrains. Bienvenue !', data: { classId: target.classId }, sendEmail: true }).catch(() => null);
    } else if (rejections >= 2) {
      await tx.classMembership.update({ where: { id: target.id }, data: { status: 'SUSPENDED', rejectedAt: new Date(), rejectionReason: params.comment ?? 'Rejected by sponsors' } });
      membershipStatus = 'SUSPENDED';
      await notifyUser({ userId: target.userId, email: targetUser?.email, type: 'MEMBERSHIP_REJECTED', title: 'Adhésion refusée', body: params.comment ?? 'Ta demande a été refusée.', data: { classId: target.classId }, sendEmail: true }).catch(() => null);
    } else {
      await notifyUser({ userId: target.userId, email: targetUser?.email, type: 'GENERIC', title: 'Parrainage mis à jour', body: `Ton parrainage a été ${params.decision === 'APPROVE' ? 'approuvé' : 'refusé'} (${approvals}/2).`, data: { classId: target.classId, approvals }, sendEmail: false }).catch(() => null);
    }

    return { sponsorship, membershipStatus, approvals, rejections };
  });
}
