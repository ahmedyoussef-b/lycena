# D7 — Smoke Test (Prod / Neon) — Template de preuves

> Remplir pendant l’exécution. Ne pas coller de secrets (tokens, URLs complètes avec credentials).

## Métadonnées

- Date/heure (UTC) :
- Environnement : prod / staging (préciser)
- URL publique :
- Branche/SHA déployé :
- Run CI D6 de référence : https://github.com/ahmedyoussef-b/lycena/actions/runs/53244829577 (SHA `517bb57`)
- Opérateur :

---

## A. Smoke RLS Neon (DB) — BLOQUANT

**Commande**
```bash
node tmp-rls-smoke.mjs
```

**Contexte DB (masqué)**
- Host Neon (masqué) :
- Branch :
- `DATABASE_URL` = pooler : oui/non
- RLS appliqué (`prisma/rls.sql`) : oui/non

**Résultat**
- [ ] `SUMMARY: 7/7 PASS`
- Sortie (coller résumé) :

```
<coller ici le résumé 7/7 + lignes PASS/FAIL>
```

**Si échec : STOP go-live.** Cause / action :

---

## B. Smoke post-déploiement (app) — BLOQUANT

| # | Cas | Attendu | Résultat | Preuve (capture/log) |
|---|---|---|---|---|
| B1 | `GET /` (home) charge | 200 + UI OK | ☐ PASS ☐ FAIL |  |
| B2 | Login Google (compte réel) | session créée | ☐ PASS ☐ FAIL |  |
| B3 | Login GitHub (compte réel) | session créée | ☐ PASS ☐ FAIL |  |
| B4 | Recherche classe pilote | résultats visibles | ☐ PASS ☐ FAIL |  |
| B5 | Demande adhésion + 2 parrainages | statut passe à ACTIVE après 2 parrainages | ☐ PASS ☐ FAIL |  |
| B6 | Consentements (4 types) | toggles persistés + historique tracé | ☐ PASS ☐ FAIL |  |
| B7 | Upload média + modération | fichier dans R2 + média visible + report/modération OK | ☐ PASS ☐ FAIL |  |
| B8 | Promotion/floutage/contrôle consentement | règles respectées (non-consentants floutés/bloqués) | ☐ PASS ☐ FAIL |  |
| B9 | Consentement famille (token) | email reçu, lien valide, décision appliquée | ☐ PASS ☐ FAIL |  |
| B10 | Cron daily manuel | 200/attendu avec `Authorization: Bearer $CRON_SECRET` | ☐ PASS ☐ FAIL |  |
| B11 | Garde-fou test auth | `ENABLE_TEST_AUTH=false` en prod (pas de login test) | ☐ PASS ☐ FAIL |  |

**Commande cron (exemple)**
```bash
curl -i -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/cron/daily
```

---

## C. S2 runtime confirmations

### S2-A — Tables NextAuth / adapter owner
```sql
SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('verification_tokens','accounts','sessions','users');
```
- [ ] Résultat vérifié
- Notes :

### S2-B — Policies `FOR ALL` (DELETE implicite)
```sql
SELECT schemaname, tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname='public' AND cmd='ALL'
ORDER BY tablename, policyname;
```
- [ ] Revue faite (chaque table validée métier)
- Notes :

### S2-C — Couverture DELETE
```sql
SELECT t.tablename,
  EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=t.tablename AND p.cmd IN ('DELETE','ALL')) AS has_delete_policy,
  EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=t.tablename) AS has_any_policy
FROM pg_tables t
WHERE t.schemaname='public'
ORDER BY has_delete_policy, t.tablename;
```
- [ ] Aucune suppression API non intentionnelle
- Notes :

---

## D. Décision

- [ ] A (RLS smoke) = 7/7 PASS
- [ ] B (smoke prod) = PASS
- [ ] C (S2) = confirmé/documenté
- [ ] `npm run pre-go-live-check` exécuté en prod = OK

**Décision :** ☐ GO-LIVE AUTORISÉ  ☐ BLOQUÉ (voir actions)

**Actions restantes / dettes acceptées :**
- 
