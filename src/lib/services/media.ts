import { prisma } from '@/lib/db';
import { withRlsContext } from '@/lib/rls';
import { getSignedUploadUrl } from '@/lib/r2';
import { detectFaces } from '@/lib/face-detection';
import { notifyUser } from '@/lib/notifications';

export async function createUploadIntent(params: {
  userId: string;
  classId: string;
  type: 'PHOTO' | 'VIDEO';
  fileName: string;
  contentType: string;
  sizeBytes: number;
}) {
  const key = `classes/${params.classId}/original/${Date.now()}-${params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  return withRlsContext({ userId: params.userId }, async (tx) => {
    // Membership check (RLS will also enforce)
    const membership = await tx.classMembership.findUnique({ where: { classId_userId: { classId: params.classId, userId: params.userId } } });
    if (!membership || membership.status !== 'ACTIVE') throw new Error('NOT_ACTIVE_CLASS_MEMBER');

    const media = await tx.media.create({
      data: {
        classId: params.classId,
        uploadedById: params.userId,
        type: params.type as any,
        status: 'UPLOADED',
        visibility: 'PRIVATE',
        originalKey: key,
        mimeType: params.contentType,
        sizeBytes: params.sizeBytes,
      },
    });

    await tx.auditLog.create({
      data: { actorId: params.userId, action: 'CREATE', entityType: 'Media', entityId: media.id, classId: params.classId, after: { status: 'UPLOADED', key } },
    });

    const uploadUrl = await getSignedUploadUrl({ key, contentType: params.contentType, expiresIn: 900 });
    return { media, uploadUrl, key };
  });
}

export async function finalizeUpload(params: { userId: string; mediaId: string; caption?: string }) {
  return withRlsContext({ userId: params.userId }, async (tx) => {
    const media = await tx.media.findUnique({ where: { id: params.mediaId } });
    if (!media) throw new Error('NOT_FOUND');
    if (media.uploadedById !== params.userId) throw new Error('FORBIDDEN');

    const updated = await tx.media.update({
      where: { id: media.id },
      data: { caption: params.caption ?? media.caption, status: 'PENDING_MODERATION' },
    });

    // Mock moderation + face detection (MVP D-22/D-23). In prod: async worker/queue.
    const detection = await detectFaces({ storageKey: media.originalKey });
    for (const face of detection.faces) {
      await tx.faceDetection.create({
        data: {
          mediaId: media.id,
          bboxX: face.bbox.x,
          bboxY: face.bbox.y,
          bboxWidth: face.bbox.width,
          bboxHeight: face.bbox.height,
          confidence: face.confidence,
          embeddingRef: face.embeddingRef ?? null,
        },
      });
      // TODO: match against consented class members to create MediaTagSuggestion; never auto-identify.
    }

    // Simple auto-moderation mock: approve images by default in MVP (human can still review/flag).
    await tx.media.update({ where: { id: media.id }, data: { status: 'APPROVED', moderatedAt: new Date(), moderationNotes: 'MVP mock moderation: auto-approved (manual review available).' } });

    // Place on private wall by default
    const privateWall = await tx.wall.findFirst({ where: { classId: media.classId, type: 'CLASS_PRIVATE' } });
    let finalStatus: 'APPROVED' | 'PUBLISHED' = 'APPROVED';
    if (privateWall) {
      await tx.mediaWallPlacement.upsert({
        where: { mediaId_wallId: { mediaId: media.id, wallId: privateWall.id } },
        create: { mediaId: media.id, wallId: privateWall.id, createdById: params.userId },
        update: { isVisible: true, removedAt: null },
      });
      await tx.media.update({ where: { id: media.id }, data: { status: 'PUBLISHED' } });
      finalStatus = 'PUBLISHED';
    }

    await tx.auditLog.create({
      data: { actorId: params.userId, action: 'STATUS_CHANGE', entityType: 'Media', entityId: media.id, classId: media.classId, before: { status: updated.status }, after: { status: finalStatus } },
    });

    const moderated = await tx.media.findUnique({ where: { id: media.id } });
    return { ...moderated!, facesDetected: detection.faces.length, detectionMode: detection.mode };
  });
}
