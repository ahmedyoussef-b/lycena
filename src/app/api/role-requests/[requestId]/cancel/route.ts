import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { transitionRoleRequest } from '@/lib/state-machines/role-request';

export async function POST(_req: Request, { params }: { params: { requestId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const result = await withRlsContext({ userId: session.user.id }, async (tx) => {
    const rr = await tx.roleRequest.findUnique({ where: { id: params.requestId } });
    if (!rr) throw new Error('NOT_FOUND');
    if (rr.userId !== session.user.id) throw new Error('FORBIDDEN');
    const next = transitionRoleRequest(rr.status as any, 'CANCEL');
    const updated = await tx.roleRequest.update({ where: { id: rr.id }, data: { status: next as any } });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'ROLE_CHANGE', entityType: 'RoleRequest', entityId: rr.id, scopeType: rr.scopeType as any, classId: rr.classId, schoolId: rr.schoolId, before: { status: rr.status }, after: { status: next } } });
    return updated;
  });
  return NextResponse.json({ item: result });
}
