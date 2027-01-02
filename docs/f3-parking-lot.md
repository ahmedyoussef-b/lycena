# f3 — Parking lot (gelé pendant l'implémentation roadmap)

## État au gel (2027-01-01)
- CI run `53183628478` (SHA `d07da75`) : **9/10 PASS, 1 FAIL** (`f3` uniquement).
- Dernier run poussé `53183106479` / `53183628478` (voir historique) — `f3` rouge.
- Cause observée : `42501 new row violates row-level security policy for table "media"` sur UPDATE `media.status='FLAGGED'` (route report).
- Diagnostic runtime (Neon prod, tx rollback) :
  - contexte RLS correct (`current_user=app_role`, `app_user_id` membre, `app_is_class_member=true`)
  - policy `media_update` en DB = USING/WITH CHECK incluant `app_is_class_member` + fallback inline-EXISTS
  - même avec `USING(true) WITH CHECK(true)` en tx, l'UPDATE échoue encore en 42501 (repro6 corrigé). **Cause non confirmée** (à reprendre).

## À reprendre (fin de roadmap)
1. Relancer `node tmp-f3-repro6.mjs` et confirmer résultat (le dernier run repro6 corrigé a bien exécuté l'UPDATE et a échoué sous true/true).
2. Investiguer cause réelle (policy RESTRICTIVE cachée ? interaction FORCE RLS/owner/role ? autre table/policy ?). Vérifier `pg_policy`/politiques toutes tables.
3. Appliquer fix ciblé (pas de `RESET ROLE` générique).
4. Retirer instrumentation de `src/app/api/media/[mediaId]/report/route.ts`.
5. Décider du fallback inline-EXISTS dans `prisma/rls.sql` (`media_update`) : garder/justifier ou simplifier.
6. Commit/push puis CI vert 10/10 → mettre à jour `docs/mvp-validation-report.md` + `docs/US_COVERAGE_MATRIX.md`.

## Fichiers concernés
- `prisma/rls.sql` (media_update fallback inline-EXISTS)
- `src/app/api/media/[mediaId]/report/route.ts` (instrumentation 500 detail)
- `src/lib/rls.ts` (contexte RLS)
- `tmp-f3-repro*.mjs`, `tmp-f3-diag*.mjs`, `tmp-media-policies.mjs`, `tmp-fn-check.mjs`, `tmp-pg-policy.mjs`

## Règle
- Pas de bypass RLS (`RESET ROLE`) comme correctif.
- Instrumentation conservée jusqu'au run vert.
- S2 runtime à clore avant D7.

---

## Dettes documentées (à clore avant D7)

### US-E07 — Reconstitution (partiel)
- **UI classe** "voir/repartager reconstitution" + bouton génération
- **Endpoint publish/share** (utiliser `assertReconstructionShareable()` déjà implémenté)
- **E2E dédié** `tests/e2e/reconstruction.spec.ts` (run final)
- **Génération réelle** (hors MVP mock — Replicate/local)

### US-E08 — Modération (partiel)
- **SLA / temps de traitement** + vue "reports" dédiée (pas seulement média en file)
- **Escalade admin lycée/plateforme** (workflow)
- **E2E dédié** `tests/e2e/moderation.spec.ts` (run final)

### US-AC01/AC03 — Admin classe (partiel)
- **E2E admin/mur/membership override** `tests/e2e/admin-class.spec.ts` (run final)
- **Valider produit** : override admin vs parrainage (les deux coexistent-ils ? lequel prime ?)

### Autres
- **CA-D04** (US-E10 effacement) — preuve CI manquante
- **Provisioning** R2 / Auth / Resend / Upstash / Vercel / domaine
- **Smoke prod** après déploiement Vercel

---

## Ordre de reprise (fin de roadmap)

1. Clôturer dette US-E07 (UI + publish/share + E2E) — **P1, débloque RGPD partage public**
2. US-E06 (vote profs) — P2, si temps
3. **Reprendre `f3`** — diagnostic ciblé (repro6 corrigé + `CTX BEFORE UPDATE`), fix propre
4. Retirer instrumentation `report/route.ts`
5. Retirer fallback inline-EXISTS ou le justifier
6. **1 run CI final** -> objectif 10/10
7. Mise à jour `mvp-validation-report.md` + `US_COVERAGE_MATRIX.md` + `d7-go-live-checklist.md` avec preuves
8. D7 go-live
