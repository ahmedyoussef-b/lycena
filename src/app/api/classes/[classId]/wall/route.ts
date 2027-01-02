import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function GET(_req: Request, { params }: { params: { classId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  try { await requireClassAdmin(session.user.id, params.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  const wall = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    let found = await tx.wall.findFirst({ where: { classId: params.classId, type: 'CLASS_PRIVATE' as any }, include: { stateChanges: { orderBy: { createdAt: 'desc' }, take: 10 } } });
    if (!found) {
      found = await tx.wall.create({ data: { type: 'CLASS_PRIVATE' as any, classId: params.classId, state: 'ACTIVE', visibility: 'LYCEE_ONLY', title: 'Mur de classe' }, include: { stateChanges: { orderBy: { createdAt: 'desc' }, take: 10 } } });
    }
    return found;
  });
  return NextResponse.json({ item: wall });
}
