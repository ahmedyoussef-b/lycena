import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: Request, { params }: { params: { job: string } }) {
  const authHeader = req.headers.get('authorization');
  const secret = process.env.CRON_SECRET;
  if (secret && authHeader !== `Bearer ${secret}`) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const now = new Date();
  if (params.job === 'expire-role-requests') {
    const res = await prisma.roleRequest.updateMany({ where: { status: 'PENDING', expiresAt: { lt: now } }, data: { status: 'EXPIRED' } });
    return NextResponse.json({ job: params.job, updated: res.count });
  }
  if (params.job === 'expire-family-consents') {
    const res = await prisma.familyConsentRequest.updateMany({ where: { status: { in: ['PENDING', 'SENT', 'VIEWED'] }, expiresAt: { lt: now } }, data: { status: 'EXPIRED' } });
    return NextResponse.json({ job: params.job, updated: res.count });
  }
  if (params.job === 'cleanup-media') {
    // D-30j retention for deleted media: mark for purge; actual R2 deletion should be done by worker.
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const items = await prisma.media.findMany({ where: { deletedAt: { lt: cutoff } }, select: { id: true, originalKey: true, publicKey: true, thumbnailKey: true } });
    // TODO: delete R2 objects and then hard-delete rows.
    return NextResponse.json({ job: params.job, candidates: items.length });
  }

  return NextResponse.json({ error: 'UNKNOWN_JOB' }, { status: 404 });
}
