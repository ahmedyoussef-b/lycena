import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { requireActiveClassMember } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function GET(_req: Request, { params }: { params: { mediaId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const media = await prisma.media.findUnique({ where: { id: params.mediaId } });
  if (!media) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try { await requireActiveClassMember(session.user.id, media.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }
  const suggestions = await prisma.mediaTagSuggestion.findMany({ where: { mediaId: params.mediaId }, orderBy: [{ confidence: 'desc' }, { createdAt: 'desc' }] });
  const tags = await prisma.mediaTag.findMany({ where: { mediaId: params.mediaId } });
  return NextResponse.json({ suggestions, tags });
}
