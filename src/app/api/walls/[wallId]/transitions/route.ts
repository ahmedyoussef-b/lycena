import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { transitionWall } from '@/lib/state-machines/wall';
import { requireClassAdmin, requirePlatformAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({
  event: z.enum(['SET_READ_ONLY', 'DISABLE', 'ENABLE', 'ARCHIVE', 'REACTIVATE']),
  reason: z.string().min(3).max(1000).optional(),
  visibility: z.enum(['LYCEE_ONLY', 'SITE_PUBLIC', 'LINK_ONLY', 'DISABLED']).optional(),
});

export async function POST(req: Request, { params }: { params: { wallId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());

  try {
    const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
      const wall = await tx.wall.findUnique({ where: { id: params.wallId } });
      if (!wall) throw new ServiceError(404, 'NOT_FOUND');
      // Permission: class wall => class admin; school/global wall => platform admin (minimal for MVP)
      if (wall.classId) {
        await requireClassAdmin(session.user.id, wall.classId);
      } else {
        await requirePlatformAdmin(session.user.id);
      }

      const next = transitionWall(wall.state as any, body.event);
      const updated = await tx.wall.update({
        where: { id: wall.id },
        data: { state: next as any, visibility: (body.visibility ?? wall.visibility) as any },
      });
      await tx.wallStateChange.create({
        data: {
          wallId: wall.id,
          oldState: wall.state as any,
          newState: next as any,
          oldVisibility: wall.visibility as any,
          newVisibility: (body.visibility ?? wall.visibility) as any,
          reason: body.reason,
          changedById: session.user.id!,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.user.id!,
          action: 'WALL_CHANGE',
          entityType: 'Wall',
          entityId: wall.id,
          classId: wall.classId ?? undefined,
          schoolId: wall.schoolId ?? undefined,
          before: { state: wall.state, visibility: wall.visibility },
          after: { state: next, visibility: body.visibility ?? wall.visibility, reason: body.reason },
        },
      });
      return updated;
    });
    return NextResponse.json({ item: result });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
