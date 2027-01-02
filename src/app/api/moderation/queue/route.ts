import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { requireClassAdmin, requirePlatformAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const classId = searchParams.get('classId');
  try {
    if (classId) await requireClassAdmin(session.user.id, classId);
    else await requirePlatformAdmin(session.user.id);
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  const where: any = { status: { in: ['PENDING_MODERATION', 'FLAGGED'] } };
  if (classId) where.classId = classId;
  const items = await prisma.media.findMany({
    where,
    orderBy: { createdAt: 'asc' },
    take: 50,
    include: {
      uploadedBy: { select: { id: true, name: true, email: true } },
      reports: { where: { status: { in: ['OPEN', 'IN_REVIEW'] as any } }, select: { id: true, reason: true, details: true, createdAt: true, reporter: { select: { name: true, email: true } } }, orderBy: { createdAt: 'desc' } },
      _count: { select: { reports: true } },
    },
  });
  return NextResponse.json({ items });
}
