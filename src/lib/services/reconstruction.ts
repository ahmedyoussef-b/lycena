import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';
import { requireActiveClassMember } from '@/lib/rbac';
import { generateReconstitution, isEligibleForReconstitution } from '@/lib/reconstitution';
import { ServiceError } from './sponsorship';

export function consentTypeForReconstruction(type: 'PHOTO' | 'VIDEO_SOUVENIR') {
  return type === 'VIDEO_SOUVENIR' ? 'VIDEO_RECONSTITUTION' : 'IMAGE_RECONSTITUTION';
}

export function canIncludeParticipant(input: {
  membershipStatus: string;
  user: { isDeleted?: boolean; excludedFromReconstitution?: boolean } | null | undefined;
  consentStatus: string | null | undefined;
}) {
  if (input.membershipStatus !== 'ACTIVE') return { included: false, reason: 'MEMBERSHIP_NOT_ACTIVE' as const };
  if (!isEligibleForReconstitution(input.user)) return { included: false, reason: 'USER_EXCLUDED_OR_DELETED' as const };
  if (input.consentStatus !== 'CONSENTED') return { included: false, reason: 'CONSENT_NOT_GRANTED' as const };
  return { included: true, reason: null };
}

export async function createClassReconstruction(params: {
  actorId: string;
  isPlatformAdmin?: boolean;
  classId: string;
  type: 'PHOTO' | 'VIDEO_SOUVENIR';
  title?: string;
  description?: string;
}) {
  await requireActiveClassMember(params.actorId, params.classId);
  const consentType = consentTypeForReconstruction(params.type);

  return withRlsContext({ userId: params.actorId, isPlatformAdmin: params.isPlatformAdmin }, async (tx) => {
    const cls = await tx.class.findUnique({ where: { id: params.classId }, select: { id: true } });
    if (!cls) throw new ServiceError(404, 'NOT_FOUND');

    const memberships = await tx.classMembership.findMany({
      where: { classId: params.classId },
    });
    const users = await tx.user.findMany({
      where: { id: { in: memberships.map((m) => m.userId) } },
      select: { id: true, isDeleted: true, excludedFromReconstitution: true },
    });
    const userById = new Map(users.map((u) => [u.id, u]));

    const consentRows = await tx.consent.findMany({
      where: { userId: { in: memberships.map((m) => m.userId) }, type: consentType as any },
      select: { userId: true, status: true },
    });
    const consentByUser = new Map(consentRows.map((c) => [c.userId, c.status]));

    const participants = memberships.map((m) => {
      const consentStatus = consentByUser.get(m.userId) ?? null;
      const user = userById.get(m.userId);
      const decision = canIncludeParticipant({
        membershipStatus: m.status,
        user,
        consentStatus,
      });
      return {
        participantType: 'STUDENT' as const,
        userId: m.userId,
        teacherId: null,
        consentStatusAtGen: (consentStatus ?? 'PENDING') as any,
        included: decision.included,
        exclusionReason: decision.reason,
      };
    });

    const includedUserIds = participants.filter((p) => p.included && p.userId).map((p) => p.userId as string);
    if (includedUserIds.length === 0) throw new ServiceError(400, 'NO_ELIGIBLE_PARTICIPANTS');

    const generated = await generateReconstitution({
      classId: params.classId,
      type: params.type,
      includedParticipantIds: includedUserIds,
      teacherIds: [],
    });

    const reconstruction = await tx.reconstruction.create({
      data: {
        classId: params.classId,
        type: params.type as any,
        status: 'DRAFT',
        title: params.title ?? null,
        description: params.description ?? null,
        createdById: params.actorId,
        outputKey: generated.outputKey,
        outputMimeType: generated.mimeType,
        thumbnailKey: generated.thumbnailKey ?? null,
        generationMeta: generated.metadata as unknown as Prisma.InputJsonValue,
        participants: { create: participants },
      },
      include: { participants: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: 'CREATE',
        entityType: 'Reconstruction',
        entityId: reconstruction.id,
        classId: params.classId,
        after: { type: params.type, included: includedUserIds.length, total: participants.length, mode: generated.mode },
      },
    });

    return reconstruction;
  });
}

export async function listClassReconstitutions(params: { actorId: string; isPlatformAdmin?: boolean; classId: string }) {
  await requireActiveClassMember(params.actorId, params.classId);
  return withRlsContext({ userId: params.actorId, isPlatformAdmin: params.isPlatformAdmin }, async (tx) => {
    return tx.reconstruction.findMany({
      where: { classId: params.classId },
      include: { participants: true },
      orderBy: { createdAt: 'desc' },
    });
  });
}

export async function assertReconstructionShareable(reconstructionId: string) {
  const r = await prisma.reconstruction.findUnique({ where: { id: reconstructionId }, include: { participants: true } });
  if (!r) throw new ServiceError(404, 'NOT_FOUND');
  const userIds = r.participants.map((p) => p.userId).filter((id): id is string => Boolean(id));
  const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, isDeleted: true, excludedFromReconstitution: true } }) : [];
  const userById = new Map(users.map((u) => [u.id, u]));

  for (const p of r.participants) {
    if (!p.included) continue;
    if (p.participantType === 'STUDENT') {
      const user = p.userId ? userById.get(p.userId) : null;
      if (!isEligibleForReconstitution(user)) throw new ServiceError(403, 'RECONSTRUCTION_CONTAINS_EXCLUDED_USER');
      // consent must still be granted
      if (p.userId) {
        const consentType = consentTypeForReconstruction(r.type as any);
        const consent = await prisma.consent.findUnique({ where: { userId_type: { userId: p.userId, type: consentType as any } } }).catch(() => null);
        if (!consent || consent.status !== 'CONSENTED') throw new ServiceError(403, 'RECONSTRUCTION_CONSENT_MISSING');
      }
    }
  }
  return r;
}

export async function publishClassReconstruction(params: { actorId: string; isPlatformAdmin?: boolean; reconstructionId: string }) {
  const existing = await prisma.reconstruction.findUnique({ where: { id: params.reconstructionId }, select: { id: true, classId: true, status: true } });
  if (!existing) throw new ServiceError(404, 'NOT_FOUND');
  await requireActiveClassMember(params.actorId, existing.classId);
  if (!['DRAFT', 'VALIDATED', 'PENDING_VALIDATION'].includes(existing.status)) {
    throw new ServiceError(409, 'INVALID_RECONSTRUCTION_STATUS');
  }
  await assertReconstructionShareable(existing.id);

  return withRlsContext({ userId: params.actorId, isPlatformAdmin: params.isPlatformAdmin }, async (tx) => {
    const before = await tx.reconstruction.findUnique({ where: { id: existing.id } });
    if (!before) throw new ServiceError(404, 'NOT_FOUND');
    const updated = await tx.reconstruction.update({
      where: { id: existing.id },
      data: { status: 'PUBLISHED' as any, publishedAt: new Date(), validatedById: params.actorId, validatedAt: before.validatedAt ?? new Date() },
      include: { participants: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: 'STATUS_CHANGE',
        entityType: 'Reconstruction',
        entityId: updated.id,
        classId: updated.classId,
        before: { status: before.status },
        after: { status: updated.status, publishedAt: updated.publishedAt },
      },
    });
    return updated;
  });
}
