import { db } from './db';

export const SEED = {
  schoolSlug: 'lycee-test-paris',
  classSlug: 'terminale-test',
  classPromoYear: 2024,
  users: {
    admin: 'admin@test.local',
    schoolAdmin: 'school@test.local',
    classAdmin: 'class@test.local',
    membre1: 'm1@test.local',
    membre2: 'm2@test.local',
    pending: 'pending@test.local',
  },
} as const;

export async function getSeed() {
  const school = await db.school.findUnique({ where: { slug: SEED.schoolSlug } });
  if (!school) throw new Error('Seed school missing');
  const cls = await db.class.findUnique({
    where: { schoolId_promoYear_slug: { schoolId: school.id, promoYear: SEED.classPromoYear, slug: SEED.classSlug } },
  });
  if (!cls) throw new Error('Seed class missing');
  const users = await db.user.findMany({ where: { email: { in: Object.values(SEED.users) } } });
  const byEmail = Object.fromEntries(users.map((u) => [u.email!, u]));
  return { school, cls, users: byEmail };
}
