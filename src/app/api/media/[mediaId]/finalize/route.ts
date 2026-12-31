import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { finalizeUpload } from '@/lib/services/media';

const schema = z.object({ caption: z.string().max(500).optional() });

export async function POST(req: Request, { params }: { params: { mediaId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json().catch(() => ({})));
  try {
    const result = await finalizeUpload({ userId: session.user.id, mediaId: params.mediaId, caption: body.caption });
    return NextResponse.json({ item: result });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? 'FINALIZE_FAILED' }, { status: 400 });
  }
}
