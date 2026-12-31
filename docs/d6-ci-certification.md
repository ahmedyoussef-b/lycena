# D6 — Certification E2E via CI (préparé)

## Statut
- ✅ D6-1 Workflow CI prêt: `.github/workflows/ci.yml`
- ✅ D6-2 Fixtures/seed/auth test prêts:
  - `src/lib/auth.ts` (provider `test-credentials` gated by `ENABLE_TEST_AUTH=true`, JWT session in test mode)
  - `prisma/seed-test.ts`
  - `tests/e2e/fixtures/*`, `tests/e2e/helpers/*`
  - `src/app/mock-r2/[...path]/route.ts` (mock R2 gated by `ENABLE_TEST_AUTH=true`)
- ✅ D6-3 Specs CA-D01..D10 déskippées/réécrites (pragmatiques, API+DB+UI): `tests/e2e/*.spec.ts`
- ⚠️ D6-4 Certification 100%: **en attente d'exécution GitHub Actions** (preuve URL requise)

## Secrets GitHub Actions à configurer
- `DATABASE_URL_TEST` (Neon branche `test`)
- `DIRECT_URL_TEST` (Neon branche `test`, direct)
- `NEXTAUTH_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- `RESEND_API_KEY`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL` (optionnel)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- `CRON_SECRET`
- (optionnel) `DATABASE_URL` pour build si besoin

## Procédure
1. Créer/configurer branche Neon `test` (reset possible à chaque run).
2. Configurer les secrets GitHub Actions.
3. Push sur `main` (ou PR) pour déclencher `CI — Certify MVP`.
4. Si échec: télécharger artefact Playwright, corriger, relancer (ne pas désactiver de tests).
5. Si vert: copier l'URL du run dans `docs/mvp-validation-report.md` et passer le statut à ✅ CERTIFIÉ.

## Notes
- Les tests E2E supposent le seed `prisma/seed-test.ts` (emails `*@test.local`, classe `lycee-test-paris / terminale-test 2024`).
- Le provider test auth est actif uniquement quand `ENABLE_TEST_AUTH=true`.
- CI utilise `next build && next start` + `wait-on`.
