# D7 — Provisionnement prod (item 1) — Secrets / Variables

> Ne jamais committer de valeurs réelles. Ce document liste les **noms**, **usages**, **où les configurer**, et les **contraintes**.

## 1. Inventaire des variables

| Variable | Obligatoire prod | Où | Usage | Notes |
|---|---:|---|---|---|
| `DATABASE_URL` | Oui | Vercel Prod/Preview, CI (si Neon) | Prisma runtime | Neon: URL pooler. Inclure `sslmode=require` |
| `DIRECT_URL` | Oui | Vercel Prod/Preview, CI | Prisma migrate | Neon: URL directe (sans pooler) |
| `NEXT_PUBLIC_APP_URL` | Oui | Vercel | URL publique app | ex. `https://lycena.app` |
| `NEXTAUTH_URL` | Oui | Vercel | NextAuth base URL | identique au domaine prod |
| `AUTH_SECRET` | Oui | Vercel/CI | NextAuth/Auth.js secret | aléatoire long, unique |
| `NEXTAUTH_SECRET` | Oui (compat) | Vercel/CI | Secret NextAuth | même valeur que `AUTH_SECRET` (compat projet) |
| `AUTH_TRUST_HOST` | Oui (CI/proxy) | Vercel/CI | Auth.js host trust | `true` |
| `AUTH_GOOGLE_ID` | Oui | Vercel | OAuth Google | console Google Cloud |
| `AUTH_GOOGLE_SECRET` | Oui | Vercel | OAuth Google | secret |
| `AUTH_GITHUB_ID` | Oui | Vercel | OAuth GitHub | OAuth app |
| `AUTH_GITHUB_SECRET` | Oui | Vercel | OAuth GitHub | secret |
| `RESEND_API_KEY` | Oui | Vercel | Emails | domaine vérifié |
| `EMAIL_FROM` | Oui | Vercel | Expéditeur emails | ex. `REVIVRE <noreply@lycena.app>` |
| `R2_ACCOUNT_ID` | Oui | Vercel | Cloudflare R2 |  |
| `R2_ACCESS_KEY_ID` | Oui | Vercel | R2 S3 credentials | least privilege |
| `R2_SECRET_ACCESS_KEY` | Oui | Vercel | R2 S3 credentials | secret |
| `R2_BUCKET_NAME` | Oui | Vercel | Bucket média | ex. `lycena-media-prod` |
| `R2_PUBLIC_BASE_URL` | Oui (si média public) | Vercel | Base URL publique média | domaine R2/public CDN |
| `UPSTASH_REDIS_REST_URL` | Oui | Vercel | Rate limiting | Upstash REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Oui | Vercel | Rate limiting | secret |
| `CRON_SECRET` | Oui | Vercel | Auth cron endpoint | header `Authorization: Bearer ...` |
| `ENABLE_TEST_AUTH` | Oui | Vercel/CI | Garde-fou auth test | **`false` en prod** |
| `FACE_DETECTION_MODE` | Oui | Vercel | Mode IA visage | `mock` en MVP |
| `RECONSTITUTION_MODE` | Oui | Vercel | Mode reconstitution | `mock` en MVP |
| `CHROMA_URL` | Non (MVP) | Vercel | Vector DB | optionnel |
| `CHROMA_AUTH_TOKEN` | Non | Vercel | Chroma auth | optionnel |
| `REPLICATE_API_TOKEN` | Non (MVP mock) | Vercel | Reconstitution externe | requis si mode replicate |
| `SENTRY_DSN` | Recommandé | Vercel | Monitoring erreurs | D7 |
| `NEXT_PUBLIC_SENTRY_DSN` | Recommandé | Vercel | Monitoring client | D7 |

## 2. Où configurer

### Vercel (Production + Preview)
- Toutes les variables ci-dessus sauf valeurs CI-only.
- `ENABLE_TEST_AUTH=false`
- `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` = domaine réel.

### GitHub Actions (si on passe à Neon CI / E2E cloud)
- Actuel (CI autonome Postgres service): pas de secrets DB externes requis.
- Si Neon CI: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `AUTH_SECRET`, et secrets d’intégration selon tests.

### Local
- `.env` / `.env.local` (jamais commit)
- Partir de `.env.example`

## 3. Commandes de vérification (après provisionnement)

```bash
# 1) Vérifier la connexion DB
npx prisma migrate deploy

# 2) Appliquer RLS
npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma

# 3) Vérifier pré-go-live
npm run pre-go-live-check
```

## 4. Garde-fous
- `ENABLE_TEST_AUTH` doit être `false` en production.
- Ne jamais utiliser les secrets prod en CI.
- Ne jamais committer `.env` / `.env.local`.
- Vérifier CORS R2 sur domaine prod uniquement (localhost en dev).
- Valider callbacks OAuth sur URL prod exacte.

## 5. Preuves à archiver (sans secrets)
- Capture Vercel env (noms uniquement)
- Capture Neon DB/branches (sans connection string)
- Capture R2 bucket/CORS (sans clés)
- Capture Resend domaine vérifié
- Capture Upstash DB
- Diff `.env.example` (commit)
