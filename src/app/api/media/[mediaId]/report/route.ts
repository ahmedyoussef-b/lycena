import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { requireActiveClassMember } from '@/lib/rbac';
import { prisma } from '@/lib/db';
import { ServiceError } from '@/lib/services/sponsorship';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({ reason: z.string().min(3).max(1000), details: z.string().max(2000).optional() });

export async function POST(req: Request, { params }: { params: { mediaId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  const media0 = await prisma.media.findUnique({ where: { id: params.mediaId } });
  if (!media0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try { await requireActiveClassMember(session.user.id, media0.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  let report;
  try {
    report = await withRlsContext({ userId: session.user.id }, async (tx) => {
      const media = await tx.media.findUnique({ where: { id: params.mediaId } });
      if (!media) throw new ServiceError(404, 'NOT_FOUND');
      const created = await tx.report.create({ data: { reporterId: session.user.id!, targetType: 'MEDIA', mediaId: media.id, reason: body.reason, details: body.details, status: 'OPEN' } });
      const diag = await tx.$queryRawUnsafe<any[]>(
        `SELECT app_is_class_member($1) as is_member, app_is_class_admin($1) as is_admin, app_current_user_id() as uid, current_setting('app.user_id', true) as guc, current_user as db_user`,
        media.classId,
      );
      try {
        await tx.media.updateMany({ where: { id: media.id }, data: { status: 'FLAGGED' } });
      } catch (ue: any) {
        throw new Error(`UPDATE_FAILED diag=${JSON.stringify(diag)} cause=${ue?.message ?? String(ue)}`);
      }
      await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'MODERATION', entityType: 'Report', entityId: created.id, classId: media.classId, after: { reason: body.reason, mediaId: media.id } } });
      return created;
    });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'REPORT_FAILED', detail: e?.message ?? String(e) }, { status: 500 });
  }

  // notify class admins (best effort)
  const admins = await prisma.roleAssignment.findMany({ where: { classId: media0.classId, status: 'ACTIVE', role: { in: ['ADMIN_CLASS', 'CO_ADMIN_CLASS'] as any } }, include: { user: true } });
  await Promise.all(admins.map((a) => notifyUser({ userId: a.userId, email: a.user.email, type: 'MEDIA_FLAGGED', title: 'Média signalé', body: `Un média a été signalé: ${body.reason}`, data: { mediaId: media0.id, classId: media0.classId }, sendEmail: true }).catch(() => null)));

  return NextResponse.json({ item: report }, { status: 201 });
}
