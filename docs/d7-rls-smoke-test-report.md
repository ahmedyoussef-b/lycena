# D7 — Item 2: RLS Smoke Test Report (Neon prod)

**Date:** 2026-12-31 (re-test post-remédiation: 2027-01-01)  
**Environnement:** Neon `neondb` (`ep-winter-base-bn19qp7g...neon.tech`) — **PROD (confirmé par l'utilisateur)**  
**Exécuté par:** `tmp-rls-smoke.mjs` (transaction + `SET LOCAL ROLE app_role` + `set_config(app.user_id/is_platform_admin, ..., true)`) sur machine utilisateur (accès Neon OK)  
**Données de test:** préfixe `rls_test_*` (2 users, 2 memberships ACTIVE, 1 admin, 1 media) — **cleanup effectué**.

## Contexte DB observé (run final)
- `current_user` / `session_user`: `neondb_owner` (connexion owner) ; RLS appliqué via **FORCE RLS + policies** (et script pose `SET LOCAL ROLE app_role`).
- RLS flags (après remédiation):
  - `class_memberships`: `relrowsecurity=true`, `relforcerowsecurity=true`
  - `media`: `relrowsecurity=true`, `relforcerowsecurity=true`
  - `users`: `relrowsecurity=true`, `relforcerowsecurity=true`

## Résultats (run final — 7/7 PASS)

| Test | Attendu | Observé | Résultat |
|---|---|---:|---|
| T1 Membre A lit sa propre classe | >=1 ligne | rows=1 | **PASS** |
| T2 Membre A lit classe B | 0 ligne | rows=0 | **PASS** |
| T3 Membre A lit médias classe B | 0 ligne | rows=0 | **PASS** |
| T4 Membre A insert media classe B | erreur RLS/denied | PostgreSQL 42501 `new row violates row-level security policy` (capturé) | **PASS** |
| T5 Membre A update membership classe B | 0 row / denied | affected=0 | **PASS** |
| T6 Admin plateforme lit classe B | >=1 ligne | rows=1 | **PASS** |
| T7 Sans contexte app | 0 / bloqué | rows=0 | **PASS** |

**Résumé:** 7/7 PASS.

## Historique
- **Run 1 (2026-12-31):** 2/7 PASS — échec dû au bypass RLS par rôle owner (`neondb_owner`) sur tables sans `FORCE ROW LEVEL SECURITY` (`class_memberships`, `media`). Script/connexion sans `SET LOCAL ROLE app_role`.
- **Run intermédiaire:** résultats invalidés par 25P02 (transaction abortée en cascade) après échec `SET LOCAL ROLE` avant création du rôle + BOM dans `rls.sql`. Non retenu.
- **Run final (post-remédiation):** 7/7 PASS.

## Remédiation appliquée (A+B)
- `prisma/rls.sql` : création idempotente rôle `app_role` (NOLOGIN NOSUPERUSER NOBYPASSRLS) + GRANTs + `GRANT app_role TO CURRENT_USER` + `FORCE ROW LEVEL SECURITY` sur tables RLS.
- `src/lib/rls.ts` : `SET LOCAL ROLE app_role` au début de `withRlsContext()` (fail-closed en prod si rôle absent).
- Fix: BOM UTF-8 supprimé de `prisma/rls.sql` (causait erreur syntaxe `prisma db execute`).

## Dette technique (à suivre post-MVP)
- La connexion DB prod utilise `neondb_owner` (owner). La protection repose sur **FORCE RLS + policies + SET LOCAL ROLE app_role**. Recommandé post-MVP: utiliser un rôle de connexion applicatif dédié non-owner (séparation migration/DDL vs runtime).
- `tmp-rls-smoke.mjs` : T4 durci pour n'accepter PASS que sur 42501 / message RLS (pas sur toute erreur). (Note: la sortie archivée ci-dessous provient du run avec la version script pré-durcissement; le code 42501 est visible dans la sortie.)

## Sortie brute (run final archivé)

```text
PS E:\coveuse\projects\cmy9dfjhx0007o72x743m0iuf> npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma
Script executed successfully.
PS E:\coveuse\projects\cmy9dfjhx0007o72x743m0iuf> node tmp-rls-smoke.mjs
Using classA=vh-paris-2005-ts2 (Terminale S2) classB=lp-tunis-1995-tc (Terminale C)
DB identity: [ { current_user: 'neondb_owner', session_user: 'neondb_owner' } ]
RLS flags: [
  {
    relname: 'class_memberships',
    relrowsecurity: true,
    relforcerowsecurity: true
  },
  { relname: 'media', relrowsecurity: true, relforcerowsecurity: true },
  { relname: 'users', relrowsecurity: true, relforcerowsecurity: true } 
]
PASS T1 member A reads own class — rows=1
PASS T2 member A reads class B memberships blocked/empty — rows=0
PASS T3 member A reads class B media blocked/empty — rows=0
PASS T4 member A insert media in class B denied — error=
Invalid `prisma.$executeRawUnsafe()` invocation:


Raw query failed. Code: `42501`. Message: `ERROR: new row violates r
PASS T5 member A update class B membership blocked (0 rows) — affected=0
PASS T6 platform admin reads class B — rows=1
PASS T7 no context blocked/empty — rows=0

SUMMARY: 7/7 PASS
Cleanup: done
```

## Statut item 2
- **VALIDÉ** (7/7 PASS, remédiation A+B appliquée, preuve archivée). Ne pas confondre avec go-live global (autres items D7 restent ouverts).

---

## Audit S2 statique (2027-01-01)

### Couverture RLS (`prisma/rls.sql`)

| Élément | Valeur | Verdict |
|---|---|---|
| Tables avec `ENABLE` + `FORCE ROW LEVEL SECURITY` | **36** | ✅ Couverture complète |
| Policies `RESTRICTIVE` | **0** | ✅ Aucune policy restrictive bloquante |
| Helpers `SECURITY DEFINER` avec `SET row_security = off` | **4** (`app_is_class_member`, `app_is_class_admin`, `app_is_school_admin`, `app_is_school_member`) | ✅ Correct |
| Fonctions non-`SECURITY DEFINER` | `app_current_user_id`, `app_is_platform_admin` (GUC only) | ✅ Pas de risque |
| GRANTs `app_role` | `USAGE` + `SELECT/INSERT/UPDATE/DELETE` sur toutes tables + séquences | ✅ Complet |
| `GRANT app_role TO CURRENT_USER` | Présent | ✅ Permet `SET LOCAL ROLE` |

**Verdict** : l'infrastructure RLS est saine statiquement. Aucun trou de policy, aucun GRANT manquant, aucune fonction `SECURITY DEFINER` sans `SET row_security = off`.

### Points S2 — décisions

#### S2 #1 — `verification_tokens` policy admin-only (`FOR ALL USING (app_is_platform_admin())`)

**Décision** : ✅ **Accepter en l'état pour le MVP**.

**Justification** : `src/lib/auth.ts` utilise `PrismaAdapter(prisma)` sur le client Prisma partagé, **hors `withRlsContext()`**. L'adapter s'exécute donc en `neondb_owner` (BYPASSRLS), et ses lectures/écritures sur `verification_tokens` ne dépendent pas des GUC `app.user_id`/`app.is_platform_admin`. Les chemins applicatifs via RLS restent protégés par les policies.

**Dette** : si un futur rôle runtime non-`BYPASSRLS` (ex. `app_role` dédié) est utilisé par l'adapter, ajouter une policy dédiée ou une connexion séparée "auth".

#### S2 #2 — Policies `FOR ALL` (incluent DELETE)

**Décision** : ⚠️ **Conserver par défaut, valider métier explicitement, tracer**.

**10 policies `FOR ALL`** identifiées :

| Policy | Table | DELETE voulu ? | Justification |
|---|---|---|---|
| `accounts_self` | `accounts` | ✅ Oui | Self-cleanup OAuth |
| `sessions_self` | `sessions` | ✅ Oui | Self-cleanup session |
| `verification_tokens_admin_only` | `verification_tokens` | ✅ Oui | Admin only, cleanup |
| `teachers_write_school_admin` | `teachers` | ❓ À confirmer produit | Admin lycée |
| `class_teachers_write` | `class_teachers` | ❓ À confirmer produit | Jonction classe-prof |
| `teacher_consents_write` | `teacher_consents` | ❓ À confirmer produit | Consentement prof |
| `placements_write` | `media_wall_placements` | ❓ À confirmer produit | Placement média-mur |
| `reconstruction_participants_write` | `reconstruction_participants` | ❓ À confirmer produit | Participants reconstitution |
| `charter_versions_write` | `ethics_charter_versions` | ❓ À confirmer produit | Versions charte |
| `vector_documents_write_service` | `vector_documents` | ✅ Oui | Service IA cleanup |

**Action** : ajouter ce tableau au rapport, demander validation produit pour les `❓`. Aucun changement de policy maintenant.

#### S2 #3 — Tables avec policies mais sans DELETE

**Décision** : ✅ **OK (pas d'exposition DELETE par défaut)**.

**23 tables** concernées : `users`, `schools`, `classes`, `class_memberships`, `consents`, `consent_history`, `media`, `reports`, `audit_logs`, `notifications`, `moderation_actions`, `media_tags`, `media_tag_suggestions`, `media_promotions`, `face_detections`, `family_consent_requests`, `role_assignments`, `role_requests`, `sponsorships`, `teachers` (via policy), `walls`, `wall_state_changes`, `reconstructions`.

**Justification** : modèle append/audit/soft-state. Les suppressions passent par `deletedAt` (soft delete) ou des transitions d'état, pas par `DELETE` SQL.

**Action** : confirmer qu'aucune route API n'émet `prisma.X.delete()` sur ces tables. À documenter.

### Dette runtime (post-MVP)

- **Rôle runtime dédié non-owner** : `neondb_owner` a `BYPASSRLS=true`, ce qui **bypass RLS sur les tables sans `FORCE RLS`**. Avec `FORCE RLS` activé sur 36 tables, le bypass est neutralisé pour ces tables, mais un rôle `app_role` dédié (sans `BYPASSRLS`) reste la posture cible post-MVP.
- **Instrumentation `f3`** : `src/app/api/media/[mediaId]/report/route.ts` conserve l'instrumentation `{ error, detail }` jusqu'au vert `f3`.
