import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { withRlsContext } from '@/lib/rls';
import { prisma } from '@/lib/db';
import { requireClassAdmin, requireSchoolAdmin, requirePlatformAdmin } from '@/lib/rbac';
import { ServiceError } from '@/lib/services/sponsorship';

export async function PATCH(_req: Request, { params }: { params: { nominationId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const ra = await prisma.roleAssignment.findUnique({ where: { id: params.nominationId } });
  if (!ra) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  try {
    if (ra.role === 'CO_ADMIN_CLASS' && ra.classId) await requireClassAdmin(session.user.id, ra.classId);
    else if (ra.role === 'CO_ADMIN_SCHOOL' && ra.schoolId) await requireSchoolAdmin(session.user.id, ra.schoolId);
    else await requirePlatformAdmin(session.user.id);
  } catch (e: any) {
    if (e instanceof ServiceError) return NextResponse.json({ error: e.code }, { status: e.status });
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const updated = await withRlsContext({ userId: session.user.id, isPlatformAdmin: Boolean((session.user as any).isPlatformAdmin) }, async (tx) => {
    const u = await tx.roleAssignment.update({ where: { id: ra.id }, data: { status: 'REVOKED', revokedAt: new Date(), revokeReason: 'Revoked by admin' } });
    await tx.auditLog.create({ data: { actorId: session.user.id!, action: 'ROLE_CHANGE', entityType: 'RoleAssignment', entityId: ra.id, scopeType: ra.scopeType as any, classId: ra.classId, schoolId: ra.schoolId, before: { status: ra.status }, after: { status: 'REVOKED' } } });
    return u;
  });
  return NextResponse.json({ item: updated });
}
