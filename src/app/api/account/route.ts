import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { anonymizeAccount } from '@/lib/services/account-gdpr';

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  try {
    const result = await anonymizeAccount(session.user.id);
    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    if (e?.message === 'USER_NOT_FOUND') return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    throw e;
  }
}
