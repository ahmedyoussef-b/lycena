import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { prisma } from '@/lib/db';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({ decision: z.enum(['APPROVE', 'REJECT']), motif: z.string().max(1000).optional() });

export async function PATCH(req: Request, { params }: { params: { promotionId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  const existing = await prisma.mediaPromotion.findUnique({ where: { id: params.promotionId }, include: { media: true } });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try { await requireClassAdmin(session.user.id, existing.media.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const promo = await tx.mediaPromotion.findUnique({ where: { id: params.promotionId }, include: { media: true } });
    if (!promo) throw new Error('NOT_FOUND');
    const status = body.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const updated = await tx.mediaPromotion.update({ where: { id: promo.id }, data: { status, validatedById: session.user.id, motif: body.motif ?? promo.motif } });

    if (body.decision === 'APPROVE') {
      await tx.mediaWallPlacement.upsert({
        where: { mediaId_wallId: { mediaId: promo.mediaId, wallId: promo.toWallId } },
        create: { mediaId: promo.mediaId, wallId: promo.toWallId, createdById: session.user.id!, isVisible: true },
        update: { isVisible: true, removedAt: null },
      });
      await tx.media.update({ where: { id: promo.mediaId }, data: { visibility: 'PUBLIC', promotedById: session.user.id!, promotedAt: new Date() } });
    }

    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'MODERATION', entityType: 'MediaPromotion', entityId: promo.id, classId: promo.media.classId, before: { status: promo.status }, after: { status, motif: body.motif } } });
    return updated;
  });

  if (body.decision === 'APPROVE') {
    const requester = await prisma.user.findUnique({ where: { id: existing.requestedById }, select: { email: true } });
    await notifyUser({ userId: existing.requestedById, email: requester?.email, type: 'GENERIC', title: 'Promotion approuvée', body: 'Ton média a été promu sur le mur public.', data: { promotionId: existing.id }, sendEmail: true }).catch(() => null);
  }
  return NextResponse.json({ item: result });
}
