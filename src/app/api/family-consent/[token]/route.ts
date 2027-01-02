import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createHash } from 'crypto';
import { prisma } from '@/lib/db';
import { notifyUser } from '@/lib/notifications';

const schema = z.object({ decision: z.enum(['APPROVE', 'REJECT']), signedDocumentKey: z.string().optional(), decisionNote: z.string().max(1000).optional() });

function hash(token: string) { return createHash('sha256').update(token).digest('hex'); }

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  const item = await prisma.familyConsentRequest.findUnique({ where: { tokenHash: hash(params.token) }, include: { teacher: true, class: { include: { school: true } } } });
  if (!item) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (item.expiresAt && item.expiresAt < new Date()) return NextResponse.json({ error: 'EXPIRED' }, { status: 410 });
  if (item.status === 'SENT') {
    await prisma.familyConsentRequest.update({ where: { id: item.id }, data: { status: 'VIEWED', viewedAt: new Date() } }).catch(() => null);
    item.status = 'VIEWED' as any;
  }
  return NextResponse.json({ item: { id: item.id, targetType: item.targetType, familyName: item.familyName, relation: item.relation, status: item.status, teacher: item.teacher, class: item.class, expiresAt: item.expiresAt } });
}

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const body = schema.parse(await req.json());
  const tokenHash = hash(params.token);
  const item = await prisma.familyConsentRequest.findUnique({ where: { tokenHash } });
  if (!item) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (item.expiresAt && item.expiresAt < new Date()) return NextResponse.json({ error: 'EXPIRED' }, { status: 410 });
  if (['APPROVED', 'REJECTED'].includes(item.status)) return NextResponse.json({ error: 'ALREADY_DECIDED' }, { status: 409 });

  const status = body.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  const consentStatus = body.decision === 'APPROVE' ? 'DECEASED_FAMILY_CONSENTED' : 'DECEASED_NO_CONSENT';

  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.familyConsentRequest.update({
      where: { id: item.id },
      data: { status: status as any, decision: consentStatus as any, decisionNote: body.decisionNote ?? null, signedDocumentKey: body.signedDocumentKey ?? null, decidedAt: new Date() },
    });
    if (item.teacherId) {
      await tx.teacherConsent.upsert({
        where: { teacherId: item.teacherId },
        create: { teacherId: item.teacherId, status: consentStatus as any, decidedByName: item.familyName, decidedByRelation: item.relation, proofDocumentKey: body.signedDocumentKey ?? null, grantedAt: body.decision === 'APPROVE' ? new Date() : null, refusedAt: body.decision === 'REJECT' ? new Date() : null },
        update: { status: consentStatus as any, decidedByName: item.familyName, decidedByRelation: item.relation, proofDocumentKey: body.signedDocumentKey ?? null, grantedAt: body.decision === 'APPROVE' ? new Date() : null, refusedAt: body.decision === 'REJECT' ? new Date() : null },
      });
    }
    await tx.auditLog.create({ data: { actorId: item.requestedById, action: 'CONSENT_CHANGE', entityType: 'FamilyConsentRequest', entityId: item.id, after: { status, consentStatus, teacherId: item.teacherId } } });
    return upd;
  });

  const requester = await prisma.user.findUnique({ where: { id: item.requestedById }, select: { email: true } });
  await notifyUser({ userId: item.requestedById, email: requester?.email, type: 'FAMILY_CONSENT_DECIDED', title: 'Décision consentement famille', body: `Décision: ${status}`, data: { familyConsentRequestId: item.id, status }, sendEmail: true }).catch(() => null);

  return NextResponse.json({ item: updated });
}
