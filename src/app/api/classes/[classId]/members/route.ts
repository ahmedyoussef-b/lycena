import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { requireClassAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function GET(_req: Request, { params }: { params: { classId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  try { await requireClassAdmin(session.user.id, params.classId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }
  const items = await prisma.classMembership.findMany({ where: { classId: params.classId }, include: { user: { select: { id: true, name: true, email: true } } }, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }] });
  return NextResponse.json({ items });
}
