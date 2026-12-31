import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function PATCH(_req: Request, { params }: { params: { notificationId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const notif = await prisma.notification.findUnique({ where: { id: params.notificationId } });
  if (!notif || notif.userId !== session.user.id) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  const updated = await prisma.notification.update({ where: { id: notif.id }, data: { readAt: new Date() } });
  return NextResponse.json({ item: updated });
}
