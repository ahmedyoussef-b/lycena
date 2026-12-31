import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { sponsorMembership, ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({
  targetMembershipId: z.string().min(1),
  decision: z.enum(['APPROVE', 'REJECT']),
  comment: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());
  try {
    const result = await sponsorMembership({
      sponsorUserId: session.user.id,
      targetMembershipId: body.targetMembershipId,
      decision: body.decision,
      comment: body.comment,
    });
    return NextResponse.json(result);
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    throw e;
  }
}
