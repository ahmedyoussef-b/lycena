import { prisma } from '@/lib/db';

/**
 * D-24 MVP mock blur: determines if a media contains faces of users who did not consent to PUBLIC_WALL.
 * Returns blurRequired + list of faceDetection ids to blur.
 * Real implementation (V2) would generate a blurred derivative image in R2.
 */
export async function evaluatePublicBlur(params: { mediaId: string; classId: string }) {
  const detections = await prisma.faceDetection.findMany({ where: { mediaId: params.mediaId } });
  if (detections.length === 0) return { blurRequired: false, reasons: [] as string[], detectionsToBlur: [] as string[] };

  // Find tags/suggestions linked to detections (validated tags or accepted suggestions)
  const tags = await prisma.mediaTag.findMany({ where: { mediaId: params.mediaId, targetType: 'USER', userId: { not: null } } });
  const taggedUserIds = tags.map((t) => t.userId!).filter(Boolean);

  if (taggedUserIds.length === 0) {
    // Unknown faces: safest MVP behavior is to require admin review before public promotion.
    return { blurRequired: true, reasons: ['UNIDENTIFIED_FACES_REQUIRE_REVIEW'], detectionsToBlur: detections.map((d) => d.id) };
  }

  const consents = await prisma.consent.findMany({
    where: { userId: { in: taggedUserIds }, type: 'PUBLIC_WALL' },
  });
  const consentByUser = new Map(consents.map((c) => [c.userId, c.status]));

  const nonConsenting = taggedUserIds.filter((uid) => consentByUser.get(uid) !== 'CONSENTED');
  if (nonConsenting.length > 0) {
    return { blurRequired: true, reasons: ['NON_CONSENTING_OR_PENDING_USERS_DETECTED'], detectionsToBlur: detections.map((d) => d.id), nonConsentingUserIds: nonConsenting };
  }

  return { blurRequired: false, reasons: [] as string[], detectionsToBlur: [] as string[] };
}
