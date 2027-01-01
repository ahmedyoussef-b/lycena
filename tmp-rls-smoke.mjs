import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

const ids = {
  userA: 'rls_test_user_a',
  userB: 'rls_test_user_b',
  admin: 'rls_test_admin',
  classA: 'vh-paris-2005-ts2', // from pilot seed
  classB: 'lp-tunis-1995-tc', // from pilot seed
  membershipA: 'rls_test_membership_a',
  membershipB: 'rls_test_membership_b',
  mediaB: 'rls_test_media_b',
};

function ok(name, cond, detail = '') {
  const status = cond ? 'PASS' : 'FAIL';
  console.log(`${status} ${name}${detail ? ' — ' + detail : ''}`);
  return cond;
}

async function main() {
  const results = [];

  // Cleanup any previous run
  await p.$executeRawUnsafe(`DELETE FROM media WHERE id = $1`, ids.mediaB).catch(() => {});
  await p.$executeRawUnsafe(`DELETE FROM class_memberships WHERE id IN ($1,$2)`, ids.membershipA, ids.membershipB).catch(() => {});
  await p.$executeRawUnsafe(`DELETE FROM users WHERE id IN ($1,$2,$3)`, ids.userA, ids.userB, ids.admin).catch(() => {});

  // Resolve class IDs (use seeded classes by id; fall back to lookup)
  const classA = await p.class.findUnique({ where: { id: ids.classA }, select: { id: true, name: true } });
  const classB = await p.class.findUnique({ where: { id: ids.classB }, select: { id: true, name: true } });
  if (!classA || !classB) {
    throw new Error(`Seed classes not found. classA=${!!classA} classB=${!!classB}. Run prisma:seed:pilot first.`);
  }
  ids.classA = classA.id;
  ids.classB = classB.id;
  console.log(`Using classA=${classA.id} (${classA.name}) classB=${classB.id} (${classB.name})`);

  // Create test users (as owner/bypass)
  await p.user.createMany({
    data: [
      { id: ids.userA, email: 'rls-test-a@example.invalid', name: 'RLS Test A' },
      { id: ids.userB, email: 'rls-test-b@example.invalid', name: 'RLS Test B' },
      { id: ids.admin, email: 'rls-test-admin@example.invalid', name: 'RLS Test Admin', isPlatformAdmin: true },
    ],
    skipDuplicates: true,
  });

  await p.classMembership.createMany({
    data: [
      { id: ids.membershipA, userId: ids.userA, classId: ids.classA, status: 'ACTIVE' },
      { id: ids.membershipB, userId: ids.userB, classId: ids.classB, status: 'ACTIVE' },
    ],
    skipDuplicates: true,
  });

  // Media owned by B in class B (for T3)
  await p.$executeRawUnsafe(`
    INSERT INTO media (id, "classId", "uploadedById", type, status, visibility, "originalKey", "mimeType", "sizeBytes", "createdAt", "updatedAt")
    VALUES ($1,$2,$3,'PHOTO','APPROVED','PRIVATE','rls/test.jpg','image/jpeg',123,now(),now())
    ON CONFLICT (id) DO NOTHING
  `, ids.mediaB, ids.classB, ids.userB);

  // Check role / FORCE RLS context
  const who = await p.$queryRawUnsafe(`SELECT current_user as current_user, session_user as session_user`);
  console.log('DB identity:', who);
  const rls = await p.$queryRawUnsafe(`
    SELECT relname, relrowsecurity, relforcerowsecurity
    FROM pg_class WHERE relname IN ('class_memberships','media','users')
    ORDER BY relname
  `);
  console.log('RLS flags:', rls);

  // T1: member A reads own class memberships
  try {
    const rows = await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.userA);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      return tx.$queryRawUnsafe(`SELECT id, "classId", status FROM class_memberships WHERE "classId" = $1`, ids.classA);
    });
    results.push(ok('T1 member A reads own class', Array.isArray(rows) && rows.length >= 1, `rows=${rows.length}`));
  } catch (e) {
    results.push(ok('T1 member A reads own class', false, `error=${e.message}`));
  }

  // T2: member A reads class B memberships (should be empty)
  try {
    const rows = await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.userA);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      return tx.$queryRawUnsafe(`SELECT id, "classId", status FROM class_memberships WHERE "classId" = $1`, ids.classB);
    });
    results.push(ok('T2 member A reads class B memberships blocked/empty', Array.isArray(rows) && rows.length === 0, `rows=${rows.length}`));
  } catch (e) {
    results.push(ok('T2 member A reads class B memberships blocked/empty', false, `error=${e.message}`));
  }

  // T3: member A reads class B media (should be empty)
  try {
    const rows = await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.userA);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      return tx.$queryRawUnsafe(`SELECT id, "classId", "uploadedById" FROM media WHERE "classId" = $1`, ids.classB);
    });
    results.push(ok('T3 member A reads class B media blocked/empty', Array.isArray(rows) && rows.length === 0, `rows=${rows.length}`));
  } catch (e) {
    results.push(ok('T3 member A reads class B media blocked/empty', false, `error=${e.message}`));
  }

  // T4: member A tries to insert media in class B (must fail with RLS violation)
  try {
    await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.userA);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      await tx.$executeRawUnsafe(`
        INSERT INTO media (id, "classId", "uploadedById", type, status, visibility, "originalKey", "mimeType", "sizeBytes", "createdAt", "updatedAt")
        VALUES ('rls_test_media_bad','${ids.classB}','${ids.userA}','PHOTO','UPLOADED','PRIVATE','rls/bad.jpg','image/jpeg',1,now(),now())
      `);
    });
    results.push(ok('T4 member A insert media in class B denied', false, 'insert succeeded (should have failed)'));
    await p.$executeRawUnsafe(`DELETE FROM media WHERE id='rls_test_media_bad'`).catch(() => {});
  } catch (e) {
    const msg = String(e.message || e);
    const isRls = e.code === '42501' || /row-level security|permission denied|insufficient_privilege/i.test(msg);
    results.push(ok('T4 member A insert media in class B denied (RLS)', isRls, `code=${e.code ?? 'n/a'} error=${msg.slice(0,120)}`));
  }

  // T5: member A updates class B membership (must affect 0 rows)
  try {
    const affected = await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.userA);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      const n = await tx.$executeRawUnsafe(`UPDATE class_memberships SET status='ACTIVE' WHERE "classId" = $1 AND id = $2`, ids.classB, ids.membershipB);
      return n;
    });
    const count = typeof affected === 'number' ? affected : Number(affected);
    results.push(ok('T5 member A update class B membership blocked (0 rows)', count === 0, `affected=${count}`));
  } catch (e) {
    // error also acceptable as "blocked"
    results.push(ok('T5 member A update class B membership blocked', true, `error=${String(e.message).slice(0,120)}`));
  }

  // T6: platform admin reads class B
  try {
    const rows = await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', $1, true)`, ids.admin);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'true', true)`);
      return tx.$queryRawUnsafe(`SELECT id, "classId", status FROM class_memberships WHERE "classId" = $1`, ids.classB);
    });
    results.push(ok('T6 platform admin reads class B', Array.isArray(rows) && rows.length >= 1, `rows=${rows.length}`));
  } catch (e) {
    results.push(ok('T6 platform admin reads class B', false, `error=${e.message}`));
  }

  // T7: no app context (should be empty/blocked)
  try {
    const rows = await p.$transaction(async (tx) => {
      // no set_config
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_role');
      await tx.$executeRawUnsafe(`SELECT set_config('app.user_id', '', true)`);
      await tx.$executeRawUnsafe(`SELECT set_config('app.is_platform_admin', 'false', true)`);
      return tx.$queryRawUnsafe(`SELECT id FROM class_memberships LIMIT 10`);
    });
    results.push(ok('T7 no context blocked/empty', Array.isArray(rows) && rows.length === 0, `rows=${rows.length}`));
  } catch (e) {
    results.push(ok('T7 no context blocked/empty', true, `error=${String(e.message).slice(0,120)}`));
  }

  const pass = results.filter(Boolean).length;
  const total = results.length;
  console.log(`\nSUMMARY: ${pass}/${total} PASS`);
  if (pass !== total) process.exitCode = 2;
}

main()
  .catch((e) => { console.error('FATAL:', e); process.exitCode = 1; })
  .finally(async () => {
    // cleanup
    try {
      await p.$executeRawUnsafe(`DELETE FROM media WHERE id IN ($1,$2)`, ids.mediaB, 'rls_test_media_bad');
      await p.$executeRawUnsafe(`DELETE FROM class_memberships WHERE id IN ($1,$2)`, ids.membershipA, ids.membershipB);
      await p.$executeRawUnsafe(`DELETE FROM users WHERE id IN ($1,$2,$3)`, ids.userA, ids.userB, ids.admin);
      console.log('Cleanup: done');
    } catch (e) {
      console.error('Cleanup failed (manual cleanup needed):', e.message);
    }
    await p.$disconnect();
  });
