import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomBytes, createHash } from 'crypto';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { prisma } from '@/lib/db';
import { requireSchoolAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';
import { sendTransactionalEmail } from '@/lib/resend';

const schema = z.object({
  targetType: z.enum(['STUDENT', 'TEACHER']),
  teacherId: z.string().optional(),
  deceasedUserId: z.string().optional(),
  classId: z.string().optional(),
  schoolId: z.string().min(1),
  familyName: z.string().min(2),
  familyEmail: z.string().email(),
  relation: z.string().min(2),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  try { await requireSchoolAdmin(session.user.id, body.schoolId); } catch (e: any) { if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status }); return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }); }

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const item = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const created = await tx.familyConsentRequest.create({
      data: { targetType: body.targetType as any, teacherId: body.teacherId ?? null, deceasedUserId: body.deceasedUserId ?? null, classId: body.classId ?? null, requestedById: session.user.id!, familyName: body.familyName, familyEmail: body.familyEmail, relation: body.relation, tokenHash, status: 'SENT', sentAt: new Date(), expiresAt },
    });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'CREATE', entityType: 'FamilyConsentRequest', entityId: created.id, schoolId: body.schoolId, after: { targetType: body.targetType, teacherId: body.teacherId } } });
    return created;
  });

  const magicLink = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/family-consent/${token}`;
  await sendTransactionalEmail({ to: body.familyEmail, subject: '[REVIVRE] Demande de consentement famille', html: `<p>Bonjour ${body.familyName},</p><p>Un consentement est demandé (${body.relation}).</p><p><a href="${magicLink}">Ouvrir le formulaire sécurisé</a></p><p>Ce lien expire dans 30 jours.</p>` }).catch(() => null);
  return NextResponse.json({ item, magicLink }, { status: 201 });
}
