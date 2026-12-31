import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { requireClassAdmin, requirePlatformAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') ?? 'PENDING';
  const classId = searchParams.get('classId');
  try {
    if (classId) await requireClassAdmin(session.user.id, classId);
    else await requirePlatformAdmin(session.user.id);
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  const items = await prisma.mediaPromotion.findMany({
    where: { status, ...(classId ? { media: { classId } } : {}) },
    include: { media: true, requestedBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });
  return NextResponse.json({ items });
}
