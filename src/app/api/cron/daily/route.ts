import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  const secret = process.env.CRON_SECRET;
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const now = new Date();
  const results: Record<string, { ok: boolean; detail?: unknown; error?: string }> = {};

  try {
    const res = await prisma.roleRequest.updateMany({
      where: { status: 'PENDING', expiresAt: { lt: now } },
      data: { status: 'EXPIRED' },
    });
    results.expireRoleRequests = { ok: true, detail: { updated: res.count } };
  } catch (e) {
    results.expireRoleRequests = { ok: false, error: String(e) };
  }

  try {
    const res = await prisma.familyConsentRequest.updateMany({
      where: { status: { in: ['PENDING', 'SENT', 'VIEWED'] as any }, expiresAt: { lt: now } },
      data: { status: 'EXPIRED' as any },
    });
    results.expireFamilyConsents = { ok: true, detail: { updated: res.count } };
  } catch (e) {
    results.expireFamilyConsents = { ok: false, error: String(e) };
  }

  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const items = await prisma.media.findMany({
      where: { deletedAt: { lt: cutoff } },
      select: { id: true },
    });
    // TODO: delete R2 objects then hard-delete rows (worker/follow-up).
    results.cleanupMedia = { ok: true, detail: { candidates: items.length } };
  } catch (e) {
    results.cleanupMedia = { ok: false, error: String(e) };
  }

  const allOk = Object.values(results).every((r) => r.ok);
  return NextResponse.json({ ok: allOk, results }, { status: allOk ? 200 : 500 });
}
