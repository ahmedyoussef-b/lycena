import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { transitionWall } from '@/lib/state-machines/wall';

const schema = z.object({
  event: z.enum(['SET_READ_ONLY', 'DISABLE', 'ENABLE', 'ARCHIVE', 'REACTIVATE']),
  reason: z.string().min(3).max(1000).optional(),
  visibility: z.enum(['LYCEE_ONLY', 'SITE_PUBLIC', 'LINK_ONLY', 'DISABLED']).optional(),
});

export async function POST(req: Request, { params }: { params: { wallId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());

  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const wall = await tx.wall.findUnique({ where: { id: params.wallId } });
    if (!wall) throw new Error('NOT_FOUND');
    // TODO: enforce permission based on wall type/scope (class admin / school admin / platform admin)

    const next = transitionWall(wall.state as any, body.event);
    const updated = await tx.wall.update({
      where: { id: wall.id },
      data: { state: next as any, visibility: body.visibility ?? wall.visibility },
    });

    await tx.wallStateChange.create({
      data: {
        wallId: wall.id,
        oldState: wall.state as any,
        newState: next as any,
        oldVisibility: wall.visibility as any,
        newVisibility: (body.visibility ?? wall.visibility) as any,
        reason: body.reason ?? null,
        changedById: session.user.id!,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id!,
        action: 'WALL_CHANGE',
        entityType: 'Wall',
        entityId: wall.id,
        scopeType: wall.classId ? 'CLASS' : wall.schoolId ? 'SCHOOL' : 'PLATFORM',
        classId: wall.classId,
        schoolId: wall.schoolId,
        before: { state: wall.state, visibility: wall.visibility },
        after: { state: next, visibility: body.visibility ?? wall.visibility },
      },
    });

    return updated;
  });

  return NextResponse.json({ item: result });
}
