import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { requestMembership, ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({
  classId: z.string().min(1),
  proofText: z.string().min(2).max(500).optional(),
  promoYear: z.number().int().min(1900).max(2100).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  try {
    const membership = await requestMembership({ userId: session.user.id, classId: body.classId, proofText: body.proofText, promoYear: body.promoYear });
    return NextResponse.json({ item: membership }, { status: 201 });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
