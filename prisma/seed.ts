import { PrismaClient, MembershipStatus, ConsentType, ConsentStatus, RoleName, RoleScopeType, RoleAssignmentStatus, RoleRequestStatus, RoleType, WallType, WallState, WallVisibility, MediaType, MediaStatus, MediaVisibility, ReconstructionType, ReconstructionStatus, ParticipantType, TeacherLifeStatus, AuditAction } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

async function main() {
  console.log('Seeding REVIVRE demo data...');

  // --- Users ---
  const adminGeneral = await prisma.user.upsert({
    where: { email: 'admin@revivre.fr' },
    update: {},
    create: {
      email: 'admin@revivre.fr',
      name: 'Admin Général',
      firstName: 'Alice',
      lastName: 'Martin',
      isPlatformAdmin: true,
      emailVerified: new Date(),
    },
  });

  const adminLycee = await prisma.user.upsert({
    where: { email: 'lycee.hugo@revivre.fr' },
    update: {},
    create: {
      email: 'lycee.hugo@revivre.fr',
      name: 'Paul Durand',
      firstName: 'Paul',
      lastName: 'Durand',
      emailVerified: new Date(),
    },
  });

  const adminClasse = await prisma.user.upsert({
    where: { email: 'classe.2005@revivre.fr' },
    update: {},
    create: {
      email: 'classe.2005@revivre.fr',
      name: 'Sophie Bernard',
      firstName: 'Sophie',
      lastName: 'Bernard',
      emailVerified: new Date(),
    },
  });

  const eleve1 = await prisma.user.upsert({
    where: { email: 'julien.petit@revivre.fr' },
    update: {},
    create: {
      email: 'julien.petit@revivre.fr',
      name: 'Julien Petit',
      firstName: 'Julien',
      lastName: 'Petit',
      emailVerified: new Date(),
    },
  });

  const eleve2 = await prisma.user.upsert({
    where: { email: 'camille.leroy@revivre.fr' },
    update: {},
    create: {
      email: 'camille.leroy@revivre.fr',
      name: 'Camille Leroy',
      firstName: 'Camille',
      lastName: 'Leroy',
      emailVerified: new Date(),
    },
  });

  const elevePending = await prisma.user.upsert({
    where: { email: 'nouveau.eleve@revivre.fr' },
    update: {},
    create: {
      email: 'nouveau.eleve@revivre.fr',
      name: 'Nouveau Eleve',
      firstName: 'Nouveau',
      lastName: 'Eleve',
      emailVerified: new Date(),
    },
  });

  // --- School ---
  const school = await prisma.school.upsert({
    where: { slug: 'lycee-victor-hugo-paris' },
    update: {},
    create: {
      name: 'Lycée Victor Hugo',
      city: 'Paris',
      postalCode: '75003',
      country: 'FR',
      slug: 'lycee-victor-hugo-paris',
      createdById: adminGeneral.id,
    },
  });

  // --- Class ---
  const classe = await prisma.class.upsert({
    where: { schoolId_promoYear_slug: { schoolId: school.id, promoYear: 2005, slug: 'terminale-s2' } },
    update: {},
    create: {
      schoolId: school.id,
      name: 'Terminale S2',
      promoYear: 2005,
      slug: 'terminale-s2',
      description: 'Promo 2005 - Terminale S2, Lycée Victor Hugo (Paris)',
      createdById: adminLycee.id,
    },
  });

  // --- Walls ---
  const [wallPrivate, wallPublic, wallSchool, wallGlobal] = await Promise.all([
    prisma.wall.upsert({
      where: { type_classId: { type: WallType.CLASS_PRIVATE, classId: classe.id } },
      update: {},
      create: { type: WallType.CLASS_PRIVATE, classId: classe.id, schoolId: school.id, state: WallState.ACTIVE, visibility: WallVisibility.DISABLED, title: 'Mur privé - Terminale S2 2005' },
    }),
    prisma.wall.upsert({
      where: { type_classId: { type: WallType.CLASS_PUBLIC, classId: classe.id } },
      update: {},
      create: { type: WallType.CLASS_PUBLIC, classId: classe.id, schoolId: school.id, state: WallState.ACTIVE, visibility: WallVisibility.LYCEE_ONLY, title: 'Mur public - Terminale S2 2005' },
    }),
    prisma.wall.upsert({
      where: { type_schoolId: { type: WallType.SCHOOL, schoolId: school.id } },
      update: {},
      create: { type: WallType.SCHOOL, schoolId: school.id, state: WallState.ACTIVE, visibility: WallVisibility.LYCEE_ONLY, title: 'Mur du Lycée Victor Hugo' },
    }),
    prisma.wall.create({
      data: { type: WallType.GLOBAL, state: WallState.ACTIVE, visibility: WallVisibility.SITE_PUBLIC, title: 'Mur public global REVIVRE' },
    }).catch(async () => prisma.wall.findFirstOrThrow({ where: { type: WallType.GLOBAL } })),
  ]);

  // --- Memberships ---
  const mAdminClasse = await prisma.classMembership.upsert({
    where: { classId_userId: { classId: classe.id, userId: adminClasse.id } },
    update: {},
    create: { classId: classe.id, userId: adminClasse.id, status: MembershipStatus.ACTIVE, proofText: 'Prof principal: Mme Lefevre', promoYear: 2005, approvedAt: new Date() },
  });
  const mEleve1 = await prisma.classMembership.upsert({
    where: { classId_userId: { classId: classe.id, userId: eleve1.id } },
    update: {},
    create: { classId: classe.id, userId: eleve1.id, status: MembershipStatus.ACTIVE, proofText: 'Prof principal: Mme Lefevre', promoYear: 2005, approvedAt: new Date() },
  });
  const mEleve2 = await prisma.classMembership.upsert({
    where: { classId_userId: { classId: classe.id, userId: eleve2.id } },
    update: {},
    create: { classId: classe.id, userId: eleve2.id, status: MembershipStatus.ACTIVE, proofText: 'Prof principal: Mme Lefevre', promoYear: 2005, approvedAt: new Date() },
  });
  const mPending = await prisma.classMembership.upsert({
    where: { classId_userId: { classId: classe.id, userId: elevePending.id } },
    update: {},
    create: { classId: classe.id, userId: elevePending.id, status: MembershipStatus.PENDING, proofText: 'Prof principal: Mme Lefevre', promoYear: 2005 },
  });

  // --- Sponsorships (2 approvals for one member, 1 for pending) ---
  await prisma.sponsorship.upsert({
    where: { targetMembershipId_sponsorUserId: { targetMembershipId: mEleve1.id, sponsorUserId: adminClasse.id } },
    update: {},
    create: { targetMembershipId: mEleve1.id, sponsorUserId: adminClasse.id, status: 'APPROVED', decidedAt: new Date() },
  });
  await prisma.sponsorship.upsert({
    where: { targetMembershipId_sponsorUserId: { targetMembershipId: mEleve1.id, sponsorUserId: eleve2.id } },
    update: {},
    create: { targetMembershipId: mEleve1.id, sponsorUserId: eleve2.id, status: 'APPROVED', decidedAt: new Date() },
  });
  await prisma.sponsorship.upsert({
    where: { targetMembershipId_sponsorUserId: { targetMembershipId: mPending.id, sponsorUserId: adminClasse.id } },
    update: {},
    create: { targetMembershipId: mPending.id, sponsorUserId: adminClasse.id, status: 'APPROVED', decidedAt: new Date() },
  });

  // --- Role assignments ---
  await prisma.roleAssignment.createMany({
    data: [
      { userId: adminLycee.id, role: RoleName.ADMIN_SCHOOL, scopeType: RoleScopeType.SCHOOL, schoolId: school.id, status: RoleAssignmentStatus.ACTIVE, assignedById: adminGeneral.id },
      { userId: adminClasse.id, role: RoleName.ADMIN_CLASS, scopeType: RoleScopeType.CLASS, classId: classe.id, schoolId: school.id, status: RoleAssignmentStatus.ACTIVE, assignedById: adminLycee.id },
    ],
    skipDuplicates: true,
  });

  // --- Consents (granular) ---
  const consentDefs: Array<{ userId: string; type: ConsentType; status: ConsentStatus }> = [
    { userId: adminClasse.id, type: ConsentType.IMAGE_RECONSTITUTION, status: ConsentStatus.CONSENTED },
    { userId: adminClasse.id, type: ConsentType.VIDEO_RECONSTITUTION, status: ConsentStatus.CONSENTED },
    { userId: adminClasse.id, type: ConsentType.PUBLIC_WALL, status: ConsentStatus.CONSENTED },
    { userId: adminClasse.id, type: ConsentType.SCHOOL_WALL, status: ConsentStatus.CONSENTED },
    { userId: eleve1.id, type: ConsentType.IMAGE_RECONSTITUTION, status: ConsentStatus.CONSENTED },
    { userId: eleve1.id, type: ConsentType.VIDEO_RECONSTITUTION, status: ConsentStatus.PENDING },
    { userId: eleve1.id, type: ConsentType.PUBLIC_WALL, status: ConsentStatus.CONSENTED },
    { userId: eleve1.id, type: ConsentType.SCHOOL_WALL, status: ConsentStatus.REFUSED },
    { userId: eleve2.id, type: ConsentType.IMAGE_RECONSTITUTION, status: ConsentStatus.REFUSED },
    { userId: eleve2.id, type: ConsentType.VIDEO_RECONSTITUTION, status: ConsentStatus.REFUSED },
    { userId: eleve2.id, type: ConsentType.PUBLIC_WALL, status: ConsentStatus.REFUSED },
    { userId: eleve2.id, type: ConsentType.SCHOOL_WALL, status: ConsentStatus.REFUSED },
  ];

  for (const c of consentDefs) {
    await prisma.consent.upsert({
      where: { userId_type: { userId: c.userId, type: c.type } },
      update: {},
      create: {
        ...c,
        grantedAt: c.status === ConsentStatus.CONSENTED ? new Date() : null,
        refusedAt: c.status === ConsentStatus.REFUSED ? new Date() : null,
        source: 'seed',
        ipAddress: '127.0.0.1',
        userAgent: 'seed-script',
      },
    });
  }

  // --- Teacher + consent ---
  const teacher = await prisma.teacher.create({
    data: {
      schoolId: school.id,
      firstName: 'Marie',
      lastName: 'Lefevre',
      displayName: 'Mme Lefevre',
      lifeStatus: TeacherLifeStatus.ALIVE,
    },
  });
  await prisma.classTeacher.create({
    data: { classId: classe.id, teacherId: teacher.id, role: 'PRINCIPAL', subject: 'Mathématiques' },
  });
  await prisma.teacherConsent.create({
    data: { teacherId: teacher.id, status: ConsentStatus.CONSENTED, grantedAt: new Date(), decidedByName: 'Marie Lefevre', notes: 'Consentement direct' },
  });

  // --- Media sample ---
  const media = await prisma.media.create({
    data: {
      classId: classe.id,
      uploadedById: adminClasse.id,
      type: MediaType.PHOTO,
      status: MediaStatus.APPROVED,
      visibility: MediaVisibility.PRIVATE,
      originalKey: 'classes/terminale-s2-2005/original/photo-001.jpg',
      thumbnailKey: 'classes/terminale-s2-2005/thumb/photo-001.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2457600,
      width: 2048,
      height: 1365,
      caption: 'Photo de classe - septembre 2004',
    },
  });

  await prisma.mediaWallPlacement.create({
    data: { mediaId: media.id, wallId: wallPrivate.id, createdById: adminClasse.id },
  });

  // --- Reconstruction sample (photo) ---
  const reconstruction = await prisma.reconstruction.create({
    data: {
      classId: classe.id,
      type: ReconstructionType.PHOTO,
      status: ReconstructionStatus.DRAFT,
      title: 'Reconstitution Terminale S2 - 2005 (v1)',
      createdById: adminClasse.id,
      generationMeta: { mode: 'photo_composite', note: 'MVP: composition à partir des photos fournies' },
    },
  });

  await prisma.reconstructionParticipant.createMany({
    data: [
      { reconstructionId: reconstruction.id, participantType: ParticipantType.STUDENT, userId: adminClasse.id, consentStatusAtGen: ConsentStatus.CONSENTED, included: true, displayOrder: 1 },
      { reconstructionId: reconstruction.id, participantType: ParticipantType.STUDENT, userId: eleve1.id, consentStatusAtGen: ConsentStatus.CONSENTED, included: true, displayOrder: 2 },
      { reconstructionId: reconstruction.id, participantType: ParticipantType.STUDENT, userId: eleve2.id, consentStatusAtGen: ConsentStatus.REFUSED, included: false, exclusionReason: 'REFUSED_IMAGE_RECONSTITUTION' },
      { reconstructionId: reconstruction.id, participantType: ParticipantType.TEACHER, teacherId: teacher.id, consentStatusAtGen: ConsentStatus.CONSENTED, included: true, displayOrder: 0 },
    ],
  });

  // --- Audit log sample ---
  await prisma.auditLog.create({
    data: {
      actorId: adminLycee.id,
      action: AuditAction.ROLE_CHANGE,
      entityType: 'RoleAssignment',
      entityId: 'seed-role-admin-classe',
      scopeType: RoleScopeType.CLASS,
      schoolId: school.id,
      classId: classe.id,
      after: { role: 'ADMIN_CLASS', userId: adminClasse.id, status: 'ACTIVE' },
      ipAddress: '127.0.0.1',
      userAgent: 'seed-script',
    },
  });

  // --- Second pilot (D-29): Tunis 1995 Terminale C ---
  const school2 = await prisma.school.upsert({
    where: { slug: 'lycee-pilote-tunis' },
    update: {},
    create: { name: 'Lycée Pilote', city: 'Tunis', country: 'TN', slug: 'lycee-pilote-tunis', createdById: adminGeneral.id },
  });
  const classe2 = await prisma.class.upsert({
    where: { schoolId_promoYear_slug: { schoolId: school2.id, promoYear: 1995, slug: 'terminale-c' } },
    update: {},
    create: { schoolId: school2.id, name: 'Terminale C', promoYear: 1995, slug: 'terminale-c', description: 'Promo 1995 - Terminale C, Lycée Pilote (Tunis)', createdById: adminGeneral.id },
  });
  for (const [type, visibility] of [[ 'CLASS_PRIVATE', 'DISABLED' ], [ 'CLASS_PUBLIC', 'DISABLED' ]] as const) {
    await prisma.wall.upsert({
      where: { type_classId: { type: type as any, classId: classe2.id } },
      update: {},
      create: { type: type as any, classId: classe2.id, schoolId: school2.id, state: 'ACTIVE' as any, visibility: visibility as any, title: `${type === 'CLASS_PRIVATE' ? 'Mur privé' : 'Mur public'} - Terminale C 1995` },
    });
  }
  await prisma.wall.upsert({
    where: { type_schoolId: { type: 'SCHOOL' as any, schoolId: school2.id } },
    update: {},
    create: { type: 'SCHOOL' as any, schoolId: school2.id, state: 'ACTIVE' as any, visibility: 'LYCEE_ONLY' as any, title: 'Mur du Lycée Pilote' },
  });

  console.log('Seed complete.');
  console.log({ school: school.slug, class: classe.slug, school2: school2.slug, class2: classe2.slug, wallPrivate: wallPrivate.id, wallPublic: wallPublic.id });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
