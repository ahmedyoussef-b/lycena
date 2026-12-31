import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedSchool(params: {
  id: string;
  name: string;
  city: string;
  country: string;
  postalCode: string;
  classId: string;
  year: number;
  className: string;
  teachers: { id: string; firstName: string; lastName: string; subject: string }[];
}) {
  const school = await prisma.school.upsert({
    where: { slug: params.id },
    update: { name: params.name, city: params.city, country: params.country },
    create: {
      id: params.id,
      name: params.name,
      city: params.city,
      country: params.country,
      slug: params.id,
    },
  });

  const slug = params.className.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const cls = await prisma.class.upsert({
    where: { schoolId_promoYear_slug: { schoolId: school.id, promoYear: params.year, slug } },
    update: { name: params.className },
    create: {
      id: params.classId,
      schoolId: school.id,
      name: params.className,
      promoYear: params.year,
      slug,
    },
  });

  for (const t of params.teachers) {
    const teacher = await prisma.teacher.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        schoolId: school.id,
        firstName: t.firstName,
        lastName: t.lastName,
        displayName: `${t.firstName} ${t.lastName}`,
        lifeStatus: 'UNKNOWN',
      },
    });

    await prisma.classTeacher.upsert({
      where: { classId_teacherId_role: { classId: cls.id, teacherId: teacher.id, role: 'TEACHER' } },
      update: { subject: t.subject },
      create: {
        classId: cls.id,
        teacherId: teacher.id,
        role: 'TEACHER',
        subject: t.subject,
      },
    });
  }

  console.log(`Seeded: ${school.name} (${school.city}) / ${cls.name} ${params.year}`);
}

async function main() {
  console.log('Seed pilote - start');

  await seedSchool({
    id: 'lycee-victor-hugo-paris',
    name: 'Lycée Victor Hugo',
    city: 'Paris',
    country: 'FR',
    postalCode: '75003',
    classId: 'vh-paris-2005-ts2',
    year: 2005,
    className: 'Terminale S2',
    teachers: [
      { id: 'vh-dupont', firstName: 'M.', lastName: 'Dupont', subject: 'Mathématiques' },
      { id: 'vh-martin', firstName: 'Mme', lastName: 'Martin', subject: 'Français' },
      { id: 'vh-bernard', firstName: 'M.', lastName: 'Bernard', subject: 'Histoire-Géographie' },
      { id: 'vh-petit', firstName: 'Mme', lastName: 'Petit', subject: 'Physique-Chimie' },
      { id: 'vh-robert', firstName: 'M.', lastName: 'Robert', subject: 'Philosophie' },
    ],
  });

  await seedSchool({
    id: 'lycee-pilote-tunis',
    name: 'Lycée Pilote',
    city: 'Tunis',
    country: 'TN',
    postalCode: '1002',
    classId: 'lp-tunis-1995-tc',
    year: 1995,
    className: 'Terminale C',
    teachers: [
      { id: 'lp-benali', firstName: 'M.', lastName: 'Ben Ali', subject: 'Mathématiques' },
      { id: 'lp-trabelsi', firstName: 'Mme', lastName: 'Trabelsi', subject: 'Français' },
      { id: 'lp-hamdi', firstName: 'M.', lastName: 'Hamdi', subject: 'Physique-Chimie' },
      { id: 'lp-gharbi', firstName: 'Mme', lastName: 'Gharbi', subject: 'Philosophie' },
      { id: 'lp-ayari', firstName: 'M.', lastName: 'Ayari', subject: 'Arabe' },
    ],
  });

  console.log('Seed pilote - done');
}

main()
  .catch((e) => {
    console.error('Seed pilote failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
