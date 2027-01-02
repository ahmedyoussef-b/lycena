# D7 — Provisioning Runbook (Prod)

> **But** : provisionner et vérifier l’infra prod sans exposer de secrets.  
> **Règle** : ne jamais committer `.env*` réels, ni coller de secrets dans les tickets/docs.

## 0) Pré-vol (avant toute action)

- [ ] Confirmer la cible: **prod go-live** (pas staging)
- [ ] Confirmer branche/déploiement: `main` (SHA certifié D6: `517bb57` ou HEAD documenté)
- [ ] Confirmer que `ENABLE_TEST_AUTH` sera `false` en prod/preview
- [ ] Avoir les accès: Vercel, Neon, Cloudflare R2, Resend, Upstash, Google OAuth, GitHub OAuth

## 1) Neon (DB)

- [ ] Créer/choisir la DB **prod** (branch prod)
- [ ] Récupérer `DATABASE_URL` = URL **pooler** (`-pooler...neon.tech`, `sslmode=require`)
- [ ] Récupérer `DIRECT_URL` = URL **directe** (sans `-pooler`)
- [ ] Vérifier que `DIRECT_URL` ≠ pooler (migrations)
- [ ] Appliquer migrations: `npx prisma migrate deploy`
- [ ] Appliquer RLS: `npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma`
- [ ] Smoke connexion: `npx prisma db execute --stdin --schema prisma/schema.prisma` (`SELECT 1`)
- [ ] (Si besoin) seed pilote contrôlé — **seulement** sur env prévu
- [ ] Preuve: capture Neon (nom projet/branch, sans connection string)

**Pièges**
- Pooler utilisé comme `DIRECT_URL` => migrations échouent.
- Mauvaise branch (staging) => smoke/RLS trompeurs.

## 2) Cloudflare R2 (médias)

- [ ] Créer bucket prod (ex. `lycena-media-prod`)
- [ ] Configurer CORS (origine prod `https://<domaine>`; localhost seulement en dev)
- [ ] Créer clés S3 least-privilege (scope bucket prod)
- [ ] Définir `R2_PUBLIC_BASE_URL` (public/CDN) selon stratégie d’accès
- [ ] Vérifier que `src/lib/r2.ts` est compatible (public URL vs presigned)
- [ ] Preuve: capture bucket/CORS (sans clés)

## 3) Auth / OAuth

- [ ] Générer `AUTH_SECRET` (long, aléatoire, unique) et `NEXTAUTH_SECRET` (= même valeur)
- [ ] Configurer `AUTH_TRUST_HOST=true`
- [ ] Google OAuth: Authorized origin `https://<domaine>` + callback `https://<domaine>/api/auth/callback/google`
- [ ] GitHub OAuth: callback `https://<domaine>/api/auth/callback/github`
- [ ] Publier l’app Google OAuth (éviter mode “Testing” limité) si go-live public
- [ ] Vérifier `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` = `https://<domaine>` (sans trailing slash)
- [ ] Preuve: captures écrans config OAuth (IDs masqués)

## 4) Resend (email)

- [ ] Domaine vérifié (SPF/DKIM/DMARC)
- [ ] Créer clé API prod
- [ ] `EMAIL_FROM` sur domaine vérifié (ex. `REVIVRE <noreply@lycena.app>`)
- [ ] Test envoi (magic link / family consent) vers adresse réelle
- [ ] Preuve: capture domaine vérifié (sans clé)

## 5) Upstash Redis (rate limit)

- [ ] Créer DB Redis prod (région proche Vercel)
- [ ] Récupérer `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
- [ ] Vérifier rate-limit actif en prod (pas de fallback silencieux)
- [ ] Preuve: capture DB (sans token)

## 6) Vercel (hébergement)

- [ ] Projet Vercel lié au repo `ahmedyoussef-b/lycena`
- [ ] Build command: `npm run build` / Install: `npm ci`
- [ ] Cron configuré (`vercel.json`): `/api/cron/daily` `0 3 * * *`
- [ ] Injecter env vars **Prod + Preview** (voir `docs/d7-provisioning-secrets.md` / `.env.example`)
- [ ] **`ENABLE_TEST_AUTH=false`** (Prod + Preview) — contrôle bloquant
- [ ] `CRON_SECRET` configuré
- [ ] Domaine prod configuré + TLS
- [ ] Déclencher déploiement, build vert
- [ ] Preuve: capture env names (sans valeurs) + URL déploiement

## 7) Vérifications post-provisioning (avant smoke fonctionnel)

```bash
npx prisma migrate deploy
npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma
npm run pre-go-live-check
node tmp-rls-smoke.mjs
```

- [ ] Migrations OK
- [ ] RLS appliqué OK
- [ ] `pre-go-live-check` OK
- [ ] `tmp-rls-smoke.mjs` = **7/7 PASS**

## 8) Go/No-Go

- [ ] Items 1–7 cochés avec preuves
- [ ] Smoke prod fonctionnel OK (`docs/d7-smoke-test.md`)
- [ ] S2 runtime confirmations OK (`docs/d7-rls-smoke-test-report.md` / notes)
- [ ] Décision go-live signée dans `docs/d7-go-live-checklist.md`
