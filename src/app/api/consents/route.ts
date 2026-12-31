import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { transitionConsent } from '@/lib/state-machines/consent';

const upsertSchema = z.object({
  type: z.enum(['IMAGE_RECONSTITUTION', 'VIDEO_RECONSTITUTION', 'PUBLIC_WALL', 'SCHOOL_WALL']),
  action: z.enum(['GRANT', 'REFUSE', 'REVOKE']),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const rows = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, (tx) =>
    tx.consent.findMany({ where: { userId: session.user.id }, orderBy: { type: 'asc' } }),
  );
  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = upsertSchema.parse(await req.json());

  try {
  const result = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const existing = await tx.consent.findUnique({ where: { userId_type: { userId: session.user.id!, type: body.type } } });
    const current = (existing?.status ?? 'PENDING') as any;
    let next: any;
    try {
      next = transitionConsent(current, body.action);
    } catch (e: any) {
      if (String(e?.message || '').startsWith('Invalid consent transition')) {
        throw new Error('INVALID_CONSENT_TRANSITION');
      }
      throw e;
    }

    const consent = await tx.consent.upsert({
      where: { userId_type: { userId: session.user.id!, type: body.type } },
      create: {
        userId: session.user.id!,
        type: body.type,
        status: next as any,
        grantedAt: next === 'CONSENTED' ? new Date() : null,
        refusedAt: next === 'REFUSED' ? new Date() : null,
        revokedAt: next === 'REVOKED' ? new Date() : null,
        source: 'settings',
      },
      update: {
        status: next as any,
        grantedAt: next === 'CONSENTED' ? new Date() : existing?.grantedAt ?? null,
        refusedAt: next === 'REFUSED' ? new Date() : existing?.refusedAt ?? null,
        revokedAt: next === 'REVOKED' ? new Date() : null,
      },
    });

    await tx.consentHistory.create({
      data: {
        consentId: consent.id,
        userId: session.user.id!,
        action: body.action,
        oldStatus: (existing?.status ?? null) as any,
        newStatus: next as any,
        actorId: session.user.id!,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id!,
        action: 'CONSENT_CHANGE',
        entityType: 'Consent',
        entityId: consent.id,
        before: existing ? { status: existing.status } : undefined,
        after: { status: next, type: body.type },
      },
    });

    // TODO (R-C03): if revoke/refuse on IMAGE_RECONSTITUTION or VIDEO_RECONSTITUTION,
    // enqueue regeneration of future/published reconstitutions for affected classes.
    return consent;
  });

  return NextResponse.json({ item: result });
  } catch (e: any) {
    if (e?.message === 'INVALID_CONSENT_TRANSITION') {
      return NextResponse.json({ error: 'INVALID_CONSENT_TRANSITION' }, { status: 409 });
    }
    throw e;
  }
}
