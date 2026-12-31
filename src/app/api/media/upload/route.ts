import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { createUploadIntent } from '@/lib/services/media';
import { requireActiveClassMember } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({
  classId: z.string().min(1),
  type: z.enum(['PHOTO', 'VIDEO']),
  fileName: z.string().min(1),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(50 * 1024 * 1024), // 50MB
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  try {
    await requireActiveClassMember(session.user.id, body.classId);
    const result = await createUploadIntent({ userId: session.user.id, ...body });
    return NextResponse.json({ uploadUrl: result.uploadUrl, mediaId: result.media.id, key: result.key });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: e.message ?? 'UPLOAD_INTENT_FAILED' }, { status: 400 });
  }
}
