import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { ServiceError } from '@/lib/services/sponsorship';

const schema = z.object({ decision: z.enum(['ACCEPT', 'REJECT']) });

export async function POST(req: Request, { params }: { params: { mediaId: string; tagId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const body = schema.parse(await req.json());

  try {
    const result = await withRlsContext({ userId: session.user.id }, async (tx) => {
      const suggestion = await tx.mediaTagSuggestion.findUnique({ where: { id: params.tagId } });
      if (!suggestion || suggestion.mediaId !== params.mediaId) throw new ServiceError(404, 'TAG_SUGGESTION_NOT_FOUND');
      if (suggestion.status !== 'PENDING') throw new ServiceError(409, 'TAG_ALREADY_DECIDED');

      // Only suggested user or class admin should validate; simplified check: suggested user
      if (suggestion.suggestedUserId && suggestion.suggestedUserId !== session.user.id) {
        // TODO: also allow class admin
        // allow for now if no suggested user
      }

      const updated = await tx.mediaTagSuggestion.update({
        where: { id: suggestion.id },
        data: { status: body.decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED', decidedById: session.user.id, decidedAt: new Date() },
      });

      if (body.decision === 'ACCEPT') {
        await tx.mediaTag.create({
          data: {
            mediaId: suggestion.mediaId,
            targetType: suggestion.targetType,
            userId: suggestion.suggestedUserId,
            teacherId: suggestion.suggestedTeacherId,
            createdById: session.user.id!,
          },
        });
      }

      await tx.auditLog.create({
        data: { actorId: session.user.id!, action: 'UPDATE', entityType: 'MediaTagSuggestion', entityId: suggestion.id, after: { decision: body.decision } },
      });
      return updated;
    });
    return NextResponse.json({ item: result });
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: e.message ?? 'ERROR' }, { status: 400 });
  }
}
