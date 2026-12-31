import { Resend } from 'resend';

export const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendTransactionalEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}) {
  if (!resend) {
    console.warn('[resend] RESEND_API_KEY missing, email skipped', { to: params.to, subject: params.subject });
    return { skipped: true as const };
  }
  const from = process.env.EMAIL_FROM ?? 'REVIVRE <noreply@lycena.app>';
  const res = await resend.emails.send({ from, ...params });
  return { skipped: false as const, id: res.data?.id };
}
