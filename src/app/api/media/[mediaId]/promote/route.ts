import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { evaluatePublicBlur } from '@/lib/services/blur';
import { prisma } from '@/lib/db';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({ toWallId: z.string().min(1), motif: z.string().max(500).optional() });

export async function POST(req: Request, { params }: { params: { mediaId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  const media0 = await prisma.media.findUnique({ where: { id: params.mediaId } });
  if (!media0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try { await requireClassAdmin(session.user.id, media0.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const media = await tx.media.findUnique({ where: { id: params.mediaId } });
    if (!media) throw new Error('NOT_FOUND');
    const wall = await tx.wall.findUnique({ where: { id: body.toWallId } });
    if (!wall) throw new Error('WALL_NOT_FOUND');

    const blur = await evaluatePublicBlur({ mediaId: media.id, classId: media.classId });

    const promotion = await tx.mediaPromotion.create({
      data: {
        mediaId: media.id,
        fromWallId: null,
        toWallId: wall.id,
        requestedById: session.user.id!,
        status: blur.blurRequired ? 'PENDING' : 'APPROVED',
        validatedById: blur.blurRequired ? null : session.user.id!,
        motif: body.motif ?? null,
      },
    });

    if (blur.blurRequired) {
      await tx.media.update({ where: { id: media.id }, data: { moderationNotes: `Blur required before public promotion: ${blur.reasons.join(',')}` } });
      await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'MODERATION', entityType: 'MediaPromotion', entityId: promotion.id, classId: media.classId, after: { status: 'PENDING', blur } } });
      return { promotion, blur, published: false };
    }

    await tx.mediaWallPlacement.upsert({
      where: { mediaId_wallId: { mediaId: media.id, wallId: wall.id } },
      create: { mediaId: media.id, wallId: wall.id, createdById: session.user.id!, isVisible: true },
      update: { isVisible: true, removedAt: null },
    });
    await tx.media.update({ where: { id: media.id }, data: { visibility: 'PUBLIC', promotedById: session.user.id!, promotedAt: new Date() } });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'WALL_CHANGE', entityType: 'MediaPromotion', entityId: promotion.id, classId: media.classId, after: { status: 'APPROVED', toWallId: wall.id } } });
    return { promotion, blur, published: true };
  });

  if (result.blur?.blurRequired) {
    const admins = await prisma.roleAssignment.findMany({ where: { classId: media0.classId, status: 'ACTIVE', role: { in: ['ADMIN_CLASS','CO_ADMIN_CLASS'] as any } }, include: { user: true } });
    await Promise.all(admins.map((a) => notifyUser({ userId: a.userId, email: a.user.email, type: 'GENERIC', title: 'Promotion en attente (floutage requis)', body: 'Un média demandé en promotion nécessite une validation (visages non consentis/non identifiés).', data: { mediaId: media0.id }, sendEmail: true }).catch(() => null)));
  }

  return NextResponse.json(result, { status: 201 });
}
