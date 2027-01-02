import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { prisma } from '@/lib/db';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({ action: z.enum(['APPROVE', 'REJECT', 'HIDE', 'REMOVE']), reason: z.string().min(3).max(1000).optional() });

export async function PATCH(req: Request, { params }: { params: { mediaId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  const media0 = await prisma.media.findUnique({ where: { id: params.mediaId } });
  if (!media0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try { await requireClassAdmin(session.user.id, media0.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const media = await tx.media.findUnique({ where: { id: params.mediaId } });
    if (!media) throw new Error('NOT_FOUND');
    const statusMap: Record<string, string> = { APPROVE: 'APPROVED', REJECT: 'REJECTED', HIDE: 'FLAGGED', REMOVE: 'REMOVED' };
    const next = statusMap[body.action];
    const updated = await tx.media.update({ where: { id: media.id }, data: { status: next as any, moderationNotes: body.reason ?? media.moderationNotes, moderatedAt: new Date() } });
    const reportStatus = body.action === 'APPROVE' || body.action === 'REJECT' ? 'DISMISSED' : 'RESOLVED';
    await tx.report.updateMany({ where: { mediaId: media.id, status: { in: ['OPEN', 'IN_REVIEW'] as any } }, data: { status: reportStatus as any, handledById: session.user.id!, handledAt: new Date(), resolution: body.reason ?? body.action } });
    await tx.moderationAction.create({ data: { actorId: session.user.id!, action: (body.action === 'APPROVE' ? 'APPROVE' : body.action === 'REMOVE' ? 'REMOVE' : body.action === 'HIDE' ? 'HIDE' : 'DISMISS_REPORT') as any, targetType: 'MEDIA', targetId: media.id, reason: body.reason ?? body.action } });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'MODERATION', entityType: 'Media', entityId: media.id, classId: media.classId, before: { status: media.status }, after: { status: next, reason: body.reason, reports: reportStatus } } });
    return updated;
  });
  return NextResponse.json({ item: result });
}
