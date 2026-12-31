import { withRlsContext } from '@/lib/rls';
import { transitionConsent, type ConsentEvent } from '@/lib/state-machines/consent';
import { prisma } from '@/lib/db';
import { notifyUser } from '@/lib/notifications';

export async function applyConsentAction(params: {
  userId: string;
  isPlatformAdmin?: boolean;
  type: 'IMAGE_RECONSTITUTION' | 'VIDEO_RECONSTITUTION' | 'PUBLIC_WALL' | 'SCHOOL_WALL';
  action: ConsentEvent;
  ipAddress?: string | null;
  userAgent?: string | null;
  source?: string;
}) {
  return withRlsContext({ userId: params.userId, isPlatformAdmin: params.isPlatformAdmin }, async (tx) => {
    const existing = await tx.consent.findUnique({ where: { userId_type: { userId: params.userId, type: params.type } } });
    const current = (existing?.status ?? 'PENDING') as any;
    const next = transitionConsent(current, params.action);

    const consent = await tx.consent.upsert({
      where: { userId_type: { userId: params.userId, type: params.type } },
      create: {
        userId: params.userId,
        type: params.type as any,
        status: next as any,
        grantedAt: next === 'CONSENTED' || next === 'DECEASED_FAMILY_CONSENTED' ? new Date() : null,
        refusedAt: next === 'REFUSED' || next === 'DECEASED_NO_CONSENT' ? new Date() : null,
        revokedAt: next === 'REVOKED' ? new Date() : null,
        source: params.source ?? 'settings',
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
      },
      update: {
        status: next as any,
        grantedAt: next === 'CONSENTED' || next === 'DECEASED_FAMILY_CONSENTED' ? new Date() : existing?.grantedAt ?? null,
        refusedAt: next === 'REFUSED' || next === 'DECEASED_NO_CONSENT' ? new Date() : existing?.refusedAt ?? null,
        revokedAt: next === 'REVOKED' ? new Date() : null,
        ipAddress: params.ipAddress ?? existing?.ipAddress ?? null,
        userAgent: params.userAgent ?? existing?.userAgent ?? null,
      },
    });

    await tx.consentHistory.create({
      data: {
        consentId: consent.id,
        userId: params.userId,
        action: params.action,
        oldStatus: (existing?.status ?? null) as any,
        newStatus: next as any,
        actorId: params.userId,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.userId,
        action: 'CONSENT_CHANGE',
        entityType: 'Consent',
        entityId: consent.id,
        before: existing ? { status: existing.status } : undefined,
        after: { status: next, type: params.type },
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
      },
    });

    // R-C03: revocation/refusal on image/video should trigger regeneration of future reconstitutions.
    if ((next === 'REVOKED' || next === 'REFUSED') && (params.type === 'IMAGE_RECONSTITUTION' || params.type === 'VIDEO_RECONSTITUTION')) {
      await tx.auditLog.create({
        data: { actorId: params.userId, action: 'RECONSTRUCTION', entityType: 'Reconstruction', entityId: 'PENDING_REGENERATION', after: { reason: 'CONSENT_WITHDRAWAL', consentType: params.type, userId: params.userId } },
      });
    }

    return consent;
  }).then(async (consent) => {
    if (params.action === 'REVOKE') {
      const memberships = await prisma.classMembership.findMany({ where: { userId: params.userId, status: 'ACTIVE' }, select: { classId: true } });
      const classIds = memberships.map((m) => m.classId);
      if (classIds.length) {
        const admins = await prisma.roleAssignment.findMany({ where: { classId: { in: classIds }, status: 'ACTIVE', role: { in: ['ADMIN_CLASS','CO_ADMIN_CLASS'] as any } }, include: { user: true } });
        await Promise.all(admins.map((a) => notifyUser({ userId: a.userId, email: a.user.email, type: 'GENERIC', title: 'Consentement révoqué', body: `Un membre a révoqué son consentement (${params.type}).`, data: { userId: params.userId, type: params.type }, sendEmail: true }).catch(() => null)));
      }
    }
    return consent;
  });
}
