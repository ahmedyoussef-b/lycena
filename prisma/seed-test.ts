import { PrismaClient, MembershipStatus, ConsentType, ConsentStatus, RoleName, RoleScopeType, RoleAssignmentStatus, WallType, WallState, WallVisibility, TeacherLifeStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({ where: { email: 'admin@test.local' }, update: {}, create: { email: 'admin@test.local', name: 'Admin Test', isPlatformAdmin: true, emailVerified: new Date() } });
  const schoolAdmin = await prisma.user.upsert({ where: { email: 'school@test.local' }, update: {}, create: { email: 'school@test.local', name: 'School Admin', emailVerified: new Date() } });
  const classAdmin = await prisma.user.upsert({ where: { email: 'class@test.local' }, update: {}, create: { email: 'class@test.local', name: 'Class Admin', emailVerified: new Date() } });
  const m1 = await prisma.user.upsert({ where: { email: 'm1@test.local' }, update: {}, create: { email: 'm1@test.local', name: 'Membre 1', emailVerified: new Date() } });
  const m2 = await prisma.user.upsert({ where: { email: 'm2@test.local' }, update: {}, create: { email: 'm2@test.local', name: 'Membre 2', emailVerified: new Date() } });
  const pending = await prisma.user.upsert({ where: { email: 'pending@test.local' }, update: {}, create: { email: 'pending@test.local', name: 'Pending User', emailVerified: new Date() } });

  const school = await prisma.school.upsert({ where: { slug: 'lycee-test-paris' }, update: {}, create: { name: 'Lycée Test', city: 'Paris', country: 'FR', slug: 'lycee-test-paris', createdById: admin.id } });
  const cls = await prisma.class.upsert({ where: { schoolId_promoYear_slug: { schoolId: school.id, promoYear: 2024, slug: 'terminale-test' } }, update: {}, create: { schoolId: school.id, name: 'Terminale Test', promoYear: 2024, slug: 'terminale-test', createdById: admin.id } });

  for (const [type, visibility] of [[WallType.CLASS_PRIVATE, WallVisibility.DISABLED], [WallType.CLASS_PUBLIC, WallVisibility.LYCEE_ONLY]] as const) {
    await prisma.wall.upsert({ where: { type_classId: { type, classId: cls.id } }, update: {}, create: { type, classId: cls.id, schoolId: school.id, state: WallState.ACTIVE, visibility, title: `${type}` } });
  }

  for (const u of [classAdmin, m1, m2]) {
    await prisma.classMembership.upsert({ where: { classId_userId: { classId: cls.id, userId: u.id } }, update: {}, create: { classId: cls.id, userId: u.id, status: MembershipStatus.ACTIVE, approvedAt: new Date() } });
  }
  await prisma.classMembership.upsert({ where: { classId_userId: { classId: cls.id, userId: pending.id } }, update: {}, create: { classId: cls.id, userId: pending.id, status: MembershipStatus.PENDING } });

  await prisma.roleAssignment.createMany({ data: [
    { userId: schoolAdmin.id, role: RoleName.ADMIN_SCHOOL, scopeType: RoleScopeType.SCHOOL, schoolId: school.id, status: RoleAssignmentStatus.ACTIVE, assignedById: admin.id },
    { userId: classAdmin.id, role: RoleName.ADMIN_CLASS, scopeType: RoleScopeType.CLASS, classId: cls.id, schoolId: school.id, status: RoleAssignmentStatus.ACTIVE, assignedById: schoolAdmin.id },
  ], skipDuplicates: true });

  console.log({ ok: true, schoolId: school.id, classId: cls.id, admin: admin.email });
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
