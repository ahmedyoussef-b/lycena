import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { exportAccountData } from '@/lib/services/account-gdpr';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const data = await exportAccountData(session.user.id);
  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="account-export-${session.user.id}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
