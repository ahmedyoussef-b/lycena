/**
 * Quick environment sanity check for REVIVRE.
 * Run: npx tsx scripts/check-env.ts
 */
const required = [
  'DATABASE_URL',
  'DIRECT_URL',
  'NEXTAUTH_URL',
  'AUTH_SECRET',
];

const optional = [
  'AUTH_GOOGLE_ID',
  'AUTH_GOOGLE_SECRET',
  'AUTH_GITHUB_ID',
  'AUTH_GITHUB_SECRET',
  'RESEND_API_KEY',
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'CHROMA_URL',
  'CRON_SECRET',
];

function ok(name: string, present: boolean, req = false) {
  const mark = present ? '✅' : (req ? '❌' : '⚠️');
  console.log(`${mark} ${name}${present ? '' : (req ? ' (MISSING, required)' : ' (missing, optional)')}`);
}

console.log('== REVIVRE env check ==');
let missingReq = 0;
for (const k of required) { const p = !!process.env[k]; if (!p) missingReq++; ok(k, p, true); }
for (const k of optional) ok(k, !!process.env[k], false);

if (missingReq > 0) {
  console.error(`\n${missingReq} required variable(s) missing.`);
  process.exit(1);
}
console.log('\nRequired variables present.');
