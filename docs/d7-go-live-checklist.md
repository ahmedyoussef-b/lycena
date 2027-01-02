# Go-Live Checklist — REVIVRE (D7)

> **GARDE-FOU BLOQUANT** : go-live interdit tant que les items 1–5 ne sont pas cochés avec preuve.
> Ordre imposé : **risque × dépendance** (un item ne se clôture pas si sa dépendance ne l'est pas).

## 0. Prérequis — D6 Certification CI (✅ CLÔTURÉ)
- [x] Run CI `CI — Certify MVP` vert sur GitHub Actions
- [x] URL du run vert archivée : https://github.com/ahmedyoussef-b/lycena/actions/runs/53244829577
- [x] SHA certifié : `517bb57` (`main`)
- [x] `docs/mvp-validation-report.md` mis à jour (preuve D6)
- [x] 13/13 E2E couverts en certification CI (dont CA-D04 famille / US-FAM01, US-E07, US-E10)

### Décision D6
- **D6 certifié le 2027-01-02** (run `53244829577`, SHA `517bb57`, 13/13 PASS). Go-live D7 reste conditionné aux items 1–5.

---

## 1. Provisionnement prod (BLOQUANT ABSOLU) — priorité 1
**Dépendances** : aucune. **Débloque** : 2, 3, 4, 5.  
**Statut actuel** : ⚠️ **partiel** (DB Neon + migrations/RLS/seed prouvés ; R2/secrets/domaine à confirmer ; statut prod vs staging à confirmer).

### 1.1 Base de données (Neon / Postgres prod)
- [x] DB Neon provisionnée (endpoint `ep-winter-base-bn19qp7g...neon.tech`, DB `neondb`) — **à confirmer : prod go-live ou staging**
- [x] `DATABASE_URL` (pooler) + `DIRECT_URL` présents dans `.env` (Neon) — vérifier que `DIRECT_URL` est bien l’endpoint direct (non-pooler) pour migrations
- [x] Migrations appliquées (`npx prisma migrate deploy`) — 2026-12-31 : 0001_init, 0002_add_vector_documents, 0003_add_media_promotions, 0004_add_excluded_from_reconstitution ✅
- [x] `prisma/rls.sql` appliqué (`npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma`) — 2026-12-31 ✅
- [x] Connexion vérifiée (`SELECT 1` via `prisma db execute --stdin`) — 2026-12-31 ✅
- [x] Seed pilote exécuté sur Neon — 2026-12-31 : `Seeded: Lycée Victor Hugo (Paris) / Terminale S2 2005` ; `Seeded: Lycée Pilote (Tunis) / Terminale C 1995` ✅
- [x] **Local (preuve partielle antérieure)** : migrations+RLS+seed sur DB locale PgAdmin (`lycena`) — 2026-12-31

### 1.2 Stockage média (Cloudflare R2)
- [ ] Bucket prod créé (`lycena-media-prod`)
- [ ] CORS configuré (origines prod + localhost dev)
- [ ] Clés API R2 créées (least privilege)
- [ ] `R2_PUBLIC_BASE_URL`/accès public défini

### 1.3 Auth / Email / Rate limit
- [ ] `AUTH_SECRET`/`NEXTAUTH_SECRET` prod générés (forts, uniques)
- [ ] OAuth Google configuré (callback prod)
- [ ] OAuth GitHub configuré (callback prod)
- [ ] Resend domaine vérifié (SPF/DKIM/DMARC) + clé API prod
- [ ] Upstash Redis prod créé (rate limiting)

### 1.4 Hébergement / Secrets
- [ ] Projet Vercel créé et lié au repo
- [ ] Domaine prod configuré (`NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL`)
- [ ] Tous les secrets injectés (Vercel Prod + Preview)
- [ ] `ENABLE_TEST_AUTH=false` en prod/preview
- [ ] Cron secret configuré

### 1.5 Preuves attendues
- [ ] Captures console (Neon/R2/Resend/Upstash/Vercel) archivées
- [x] `.env.example` à jour (diff committé)
- [x] `docs/d7-provisioning-secrets.md` complété (sans valeurs secrètes)

---

## 2. RLS en prod (BLOQUANT SÉCURITÉ) — priorité 2
**Dépendances** : 1. **Statut: ✅ VALIDÉ (Neon prod, 7/7 PASS, 2027-01-01).**

- [x] Connexion app/runtime utilise un rôle non-owner (ou contexte RLS effectif prouvé) — **remédiation A+B**: `app_role` créé + `SET LOCAL ROLE app_role` dans `withRlsContext()` + `FORCE ROW LEVEL SECURITY` sur tables RLS. Connexion DB reste owner Neon (dette: séparer rôle runtime dédié post-MVP).
- [x] Test cross-tenant: user classe A ne lit/écrit pas classe B — PASS (T2/T5)
- [x] Test média: upload/read limité à la classe membre — PASS (T3/T4 42501)
- [x] Test admin plateforme: accès contrôlé conforme — PASS (T6)
- [x] Logs/preuve de tests conservés

### Préparation
- [x] Procédure prête : `docs/d7-rls-smoke-test.md`
- [x] Script exécutable prêt : `tmp-rls-smoke.mjs` (cleanup inclus, T4 durci 42501)

### Preuve
- [x] `docs/d7-rls-smoke-test-report.md` — **VALIDÉ 7/7 PASS (Neon prod, 2027-01-01, post-remédiation A+B)**
- [x] Re-test après remédiation rôle/FORCE RLS → 7/7 PASS

---

## 3. US-E10 — RGPD effacement/export (BLOQUANT LÉGAL, P0) — priorité 3
**Dépendances** : 1 (et 2 recommandé).

- [x] Route/service export données utilisateur (JSON) implémenté (`GET /api/account/export`)
- [x] Route/service suppression compte (anonymisation PII + invalidation sessions/accounts) implémenté (`DELETE /api/account`)
- [x] L1 — exclusion des comptes anonymisés des reconstitutions futures (marqueur `excludedFromReconstitution` + filtre + tests)
- [ ] L2 — invalidation/régénération des reconstitutions en cache (P2 post-go-live, seulement si artefacts persistés existent)
- [x] E2E ciblé ajouté (`tests/e2e/f6-gdpr.spec.ts`)
- [x] Preuve CI verte (run `53244829577`)
- [x] Matrice US-E10 passée à ✅ avec preuve

### Preuve attendue
- [x] Run CI URL : https://github.com/ahmedyoussef-b/lycena/actions/runs/53244829577
- [x] `docs/US_COVERAGE_MATRIX.md` mis à jour

---

## 4. CA-D04 — Consentement famille bout-en-bout (P0) — priorité 4
**Dépendances** : 1, 2.

- [x] E2E dédié family-consent (création demande → token → décision famille → statut/consentement appliqué)
- [x] Exécution CI verte sur env prod-like (secrets DB test + auth test)
- [x] Cas refus / token invalide couverts (nominal + négatif dans suite E2E)
- [x] Matrice CA-D04/US-FAM01 passée à ✅ avec preuve

### Preuve attendue
- [x] Run CI URL + spec `tests/e2e/fam-consent.spec.ts` (2/2 PASS, run `53244829577`)

---

## 5. Smoke test post-déploiement (BLOQUANT FINAL) — priorité 5
**Dépendances** : 1–4 + déploiement.

- [ ] Déploiement prod effectué (URL publique)
- [ ] Login Google OK
- [ ] Login GitHub OK
- [ ] Recherche classe pilote OK
- [ ] Demande adhésion + 2 parrainages OK
- [ ] Consentements (4 types) OK
- [ ] Upload média + modération OK
- [ ] Promotion/floutage/contrôle consentement OK
- [ ] Consentement famille (CA-D04) OK
- [ ] Cron daily manuel OK (`Authorization: Bearer $CRON_SECRET`)
- [ ] Aucun secret test exposé (`ENABLE_TEST_AUTH=false`)

### Preuve attendue
- [ ] `docs/d7-smoke-test.md` (horodaté, URL prod, résultats, captures)
- [ ] `npm run pre-go-live-check` exécuté en prod = GO-LIVE AUTORISÉ

---

## Décision go-live
- [ ] Items 1–5 cochés avec preuves
- [ ] D7 checklist signée
- [ ] Go-live autorisé

---

## État D6 — ✅ CERTIFIÉ (2027-01-02)

| Élément | Valeur |
|---|---|
| **Run CI** | https://github.com/ahmedyoussef-b/lycena/actions/runs/53244829577 |
| **SHA** | `517bb57` |
| **Statut** | ✅ **success** |
| **E2E** | **13/13 pass** (7.1s) |
| **Durée** | 2m4s |
| **Rapport** | `docs/mvp-validation-report.md` |

**D6 certifié le 2027-01-02.** Tous les P0/P1 métier sont couverts en CI.

### Historique des runs

| Run | SHA | Statut | Commentaire |
|---|---|---|---|
| `53244829577` | `517bb57` | ✅ **success** | **D6 certifié — 13/13** |
| `53244350860` | `703017a` | ❌ failure | `reconstruction` (orphelin user) |
| `53243874606` | `bbd6eea` | ❌ failure | `reconstruction` (42501) — `f3` ✅, `fam-consent` ✅ |
| `53241009956` | `6418cef` | ❌ failure | `f3` + `fam-consent` + `reconstruction` |
| `53028168913` | `796d08a` | ✅ success | Historique (périmé) |

## S2 — Points de vigilance (audit statique fait)

| Point | Décision | Preuve |
|---|---|---|
| `verification_tokens` policy | ✅ Accepté (adapter en owner/BYPASSRLS) | `src/lib/auth.ts` — `PrismaAdapter(prisma)` hors `withRlsContext()` |
| 10 policies `FOR ALL` avec DELETE | ⚠️ À valider métier (tableau dans rapport RLS) | `docs/d7-rls-smoke-test-report.md` |
| 23 tables sans DELETE | ✅ OK (soft-delete/append-only) | À confirmer : aucune route n'émet `delete()` |

**Dette runtime** : rôle `app_role` dédié non-owner post-MVP ; `neondb_owner` a `BYPASSRLS=true`, neutralisé par `FORCE RLS` sur 36 tables.

## Blocages D7 restants

| # | Blocage | Action |
|---|---|---|
| 1 | Provisioning R2 / Auth / Resend / Upstash / Vercel / domaine | `docs/d7-provisioning-secrets.md` |
| 2 | S2 runtime confirmé en prod | Smoke test `d7-rls-smoke-test.md` sur Neon prod |
| 3 | Smoke prod | Après déploiement Vercel |
| 4 | Nettoyage debug temporaire `reconstitutions` (detail 500) | Retirer avant/pour go-live (non bloquant CI) |

**D6 certifié. D7 en vue.**
