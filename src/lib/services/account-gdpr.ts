import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';

export async function exportAccountData(userId: string) {
  return withRlsContext({ userId }, async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        firstName: true,
        lastName: true,
        image: true,
        isPlatformAdmin: true,
        isDeleted: true,
        deletedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const [memberships, consents, consentHistory, mediaUploads, reportsMade, roleRequests] = await Promise.all([
      tx.classMembership.findMany({ where: { userId }, include: { class: { select: { id: true, name: true, promoYear: true, schoolId: true } } } }),
      tx.consent.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      tx.consentHistory.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      tx.media.findMany({ where: { uploadedById: userId }, select: { id: true, classId: true, type: true, status: true, visibility: true, createdAt: true, originalKey: true } }),
      tx.report.findMany({ where: { reporterId: userId }, orderBy: { createdAt: 'desc' } }),
      tx.roleRequest.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      user,
      memberships,
      consents,
      consentHistory,
      mediaUploads,
      reportsMade,
      roleRequests,
    };
  });
}

export async function anonymizeAccount(userId: string) {
  return withRlsContext({ userId }, async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('USER_NOT_FOUND');
    if (user.isDeleted) return { alreadyDeleted: true, userId };

    const anonymizedEmail = `deleted-${user.id}@invalid.local`;

    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: 'STATUS_CHANGE',
        entityType: 'User',
        entityId: userId,
        before: { email: user.email, name: user.name, isDeleted: user.isDeleted },
        after: { email: anonymizedEmail, isDeleted: true },
      },
    });

    // Remove auth/session artifacts
    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.verificationToken.deleteMany({ where: { identifier: user.email } });

    // Anonymize PII + exclude from future reconstitutions (L1)
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        email: anonymizedEmail,
        name: 'Utilisateur supprimé',
        firstName: null,
        lastName: null,
        image: null,
        hashedPassword: null,
        isDeleted: true,
        deletedAt: new Date(),
        excludedFromReconstitution: true,
      },
      select: { id: true, email: true, isDeleted: true, deletedAt: true, excludedFromReconstitution: true },
    });

    return { alreadyDeleted: false, user: updated };
  });
}
