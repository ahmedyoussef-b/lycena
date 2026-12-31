import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const checks: { name: string; ok: boolean; detail?: string }[] = [];

  const requiredEnv = [
    'DATABASE_URL',
    'DIRECT_URL',
    'NEXTAUTH_URL',
    'NEXTAUTH_SECRET',
    'AUTH_SECRET',
    'AUTH_GOOGLE_ID',
    'AUTH_GOOGLE_SECRET',
    'AUTH_GITHUB_ID',
    'AUTH_GITHUB_SECRET',
    'RESEND_API_KEY',
    'EMAIL_FROM',
    'R2_ACCOUNT_ID',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET_NAME',
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'CRON_SECRET',
  ];

  for (const key of requiredEnv) {
    checks.push({ name: `ENV ${key}`, ok: !!process.env[key] && process.env[key] !== 'replace-me' });
  }

  checks.push({
    name: 'ENABLE_TEST_AUTH=false',
    ok: process.env.ENABLE_TEST_AUTH === 'false' || process.env.ENABLE_TEST_AUTH === undefined,
    detail: `value=${String(process.env.ENABLE_TEST_AUTH)}`,
  });
  checks.push({
    name: 'NEXTAUTH_URL is https',
    ok: (process.env.NEXTAUTH_URL ?? '').startsWith('https://'),
    detail: process.env.NEXTAUTH_URL,
  });

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.push({ name: 'DB connection', ok: true });
  } catch (e) {
    checks.push({ name: 'DB connection', ok: false, detail: String(e) });
  }

  try {
    const schools = await prisma.school.count();
    checks.push({ name: 'Pilot seed present (schools > 0)', ok: schools > 0, detail: `schools=${schools}` });
  } catch (e) {
    checks.push({ name: 'Pilot seed present (schools > 0)', ok: false, detail: String(e) });
  }

  console.log('\nPre-go-live check\n');
  let allOk = true;
  for (const c of checks) {
    const icon = c.ok ? '✅' : '❌';
    console.log(`${icon} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
    if (!c.ok) allOk = false;
  }
  console.log(`\n${allOk ? 'GO-LIVE AUTORISE' : 'GO-LIVE BLOQUE'}\n`);
  process.exit(allOk ? 0 : 1);
}

check().finally(() => prisma.$disconnect());
