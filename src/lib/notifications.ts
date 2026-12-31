import { prisma } from '@/lib/db';
import { sendTransactionalEmail } from '@/lib/resend';

type NotifType = 'MEMBERSHIP_PENDING' | 'MEMBERSHIP_APPROVED' | 'MEMBERSHIP_REJECTED' | 'ROLE_REQUEST_SUBMITTED' | 'ROLE_REQUEST_APPROVED' | 'ROLE_REQUEST_REJECTED' | 'CONSENT_REMINDER' | 'MEDIA_TAG_SUGGESTION' | 'MEDIA_FLAGGED' | 'RECONSTRUCTION_READY' | 'RECONSTRUCTION_PUBLISHED' | 'FAMILY_CONSENT_REQUEST' | 'FAMILY_CONSENT_DECIDED' | 'MODERATION_DECISION' | 'WALL_STATE_CHANGED' | 'GENERIC';

export async function createInAppNotification(params: { userId: string; type: NotifType; title: string; body?: string; data?: any }) {
  return prisma.notification.create({ data: { userId: params.userId, type: params.type as any, title: params.title, body: params.body, data: params.data ?? undefined } });
}

export async function notifyUser(params: { userId: string; email?: string | null; type: NotifType; title: string; body?: string; data?: any; sendEmail?: boolean }) {
  await createInAppNotification({ userId: params.userId, type: params.type, title: params.title, body: params.body, data: params.data });
  if (params.sendEmail && params.email) {
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.5"><h2>${escapeHtml(params.title)}</h2>${params.body ? `<p>${escapeHtml(params.body)}</p>` : ''}<p style="color:#666;font-size:12px">REVIVRE — Retrouve ta classe. Sans jamais trahir personne.</p></div>`;
    await sendTransactionalEmail({ to: params.email, subject: `[REVIVRE] ${params.title}`, html, text: params.body ?? params.title });
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
