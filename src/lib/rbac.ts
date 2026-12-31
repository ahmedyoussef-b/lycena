import { prisma } from '@/lib/db';
import { ServiceError } from '@/lib/services/sponsorship';

export async function getMembership(userId: string, classId: string) {
  return prisma.classMembership.findUnique({ where: { classId_userId: { classId, userId } } });
}

export async function requireAuth(userId?: string | null): Promise<string> {
  if (!userId) throw new ServiceError(401, 'UNAUTHORIZED');
  return userId;
}

export async function requireSelf(userId: string, ownerId: string) {
  if (userId !== ownerId) throw new ServiceError(403, 'FORBIDDEN');
}

export async function requireActiveClassMember(userId: string, classId: string) {
  const m = await getMembership(userId, classId);
  if (!m || m.status !== 'ACTIVE') throw new ServiceError(403, 'ACTIVE_CLASS_MEMBER_REQUIRED');
  return m;
}

export async function requireClassAdmin(userId: string, classId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isPlatformAdmin: true } });
  if (user?.isPlatformAdmin) return { platform: true };
  const ra = await prisma.roleAssignment.findFirst({
    where: { userId, classId, status: 'ACTIVE', role: { in: ['ADMIN_CLASS', 'CO_ADMIN_CLASS'] as any } },
  });
  if (!ra) throw new ServiceError(403, 'CLASS_ADMIN_REQUIRED');
  return ra;
}

export async function requireSchoolAdmin(userId: string, schoolId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isPlatformAdmin: true } });
  if (user?.isPlatformAdmin) return { platform: true };
  const ra = await prisma.roleAssignment.findFirst({
    where: { userId, schoolId, status: 'ACTIVE', role: { in: ['ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL'] as any } },
  });
  if (!ra) throw new ServiceError(403, 'SCHOOL_ADMIN_REQUIRED');
  return ra;
}

export async function requirePlatformAdmin(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isPlatformAdmin: true } });
  if (!user?.isPlatformAdmin) throw new ServiceError(403, 'PLATFORM_ADMIN_REQUIRED');
  return user;
}

