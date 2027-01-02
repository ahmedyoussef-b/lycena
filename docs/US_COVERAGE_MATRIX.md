# REVIVRE — Matrice de couverture User Stories ↔ MVP existant

**Version** : 1.2 (certification CI)  
**Date** : 2026-12-31  
**Source de vérité** : workspace `cmy9dfjhx0007o72x743m0iuf` (inspection routes/services/tests/schema)  
**Validation locale D5** : `prisma validate` ✅, `tsc --noEmit` ✅, `vitest 4/4` ✅, `next build` ✅  
**Certification D6** : ✅ **CERTIFIÉ CI** — https://github.com/ahmedyoussef-b/lycena/actions/runs/53028168913 (SHA `796d08a`)

## Légende
- ✅ Couvert (implémenté, preuve locale/code présente)
- 🟡 Partiel (implémenté partiellement / preuve E2E CI manquante / UX incomplète)
- ❌ Manquant
- ⏸️ Hors MVP

**P0** bloque go-live D7. **P1** MVP critique. **P2** amélioration.

## 1. Élève (membre)

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-E01 Rechercher lycée + classe | 🟡 | `src/app/(app)/search/page.tsx`, layout app | Build/TS OK; pas de preuve E2E CI | Vérifier filtres ville/lycée/année/nom + UX complète | P1 |
| US-E02 Inscription + parrainage 2 membres | 🟡 | `src/app/api/memberships/route.ts`, `src/app/api/sponsorships/route.ts`, `src/lib/services/sponsorship.ts`, `src/app/(app)/classes/[classId]/pending/page.tsx` | E2E spec prête `tests/e2e/f1-membership.spec.ts`; unit/state-machine partiel; CI PENDING | Confirmer règle 2 parrainages active en DB+service dans tous cas | **P0** |
| US-E03 Consentements granulaires (4 types) | 🟡 | `src/app/(app)/settings/consents/page.tsx`, `src/app/api/consents/route.ts`, `src/lib/services/consent.ts`, `src/lib/state-machines/*` | `tests/unit/state-machines/consent.test.ts` ✅ (4/4); E2E `tests/e2e/f2-consent.spec.ts` prêt; CI PENDING | Vérifier UI 4 types exacts + historique visible complet | **P0** |
| US-E04 Upload photos/vidéos mur privé | 🟡 | `src/app/api/media/upload/route.ts`, `src/app/api/media/[mediaId]/finalize/route.ts`, `src/lib/services/media.ts`, `src/lib/r2.ts`, `src/app/(app)/classes/[classId]/page.tsx` | E2E `tests/e2e/f3-media.spec.ts` prêt; CI PENDING | Vérifier upload vidéo, limites, UX progression, modération réelle | P1 |
| US-E05 Suggestions tags IA + validation humaine | 🟡 | `src/app/api/media/[mediaId]/tags/route.ts`, `src/app/api/media/[mediaId]/tags/[tagId]/route.ts`, `src/lib/face-detection.ts` (mock) | Pas d’E2E dédié; build/TS OK | Détection mock MVP; validation humaine à confirmer bout-en-bout | P2 |
| US-E06 Voter pour professeurs à inclure | ❌/🟡 | Modèle/schema présent (`Teacher*` tables) mais pas de route/UI vote explicite trouvée | Aucune preuve | Fonctionnalité vote profs non confirmée côté UI/API | P2 |
| US-E07 Reconstitution classe (photo/vidéo souvenir) | 🟡 Partiel local | `src/lib/reconstitution.ts`, `src/lib/services/reconstruction.ts`, `src/app/api/reconstitutions/route.ts`, `src/app/api/reconstitutions/[id]/route.ts` | `tsc` + `vitest 14/14` local (éligibilité/consent/GDPR) | UI/publish-share/E2E manquants ; mock only | P1 |
| US-E08 Signaler contenu / modération | 🟡 Partiel local | `src/app/api/media/[mediaId]/report/route.ts` (inchangé), `src/app/api/moderation/queue/route.ts`, `src/app/api/moderation/[mediaId]/route.ts`, UI modération classe | `tsc` + `vitest 14/14` local ; E2E non certifié CI | SLA/escalade/vue reports dédiée/E2E à faire ; f3 report parké | P1 |
| US-E09 Demander à devenir admin classe | 🟡 | `src/app/api/role-requests/route.ts`, `[requestId]/approve|reject|cancel`, `src/app/(app)/admin/role-requests/page.tsx` | E2E `tests/e2e/f4-role-requests.spec.ts` prêt | Vérifier règles d’éligibilité par rôle/scope | P2 |
| US-E10 Droit à l'effacement + export | 🟡 | `src/app/api/account/route.ts` (DELETE), `src/app/api/account/export/route.ts` (GET), `src/lib/services/account-gdpr.ts`, `src/lib/reconstitution.ts` (`isEligibleForReconstitution`), migration `0004_add_excluded_from_reconstitution` | E2E `tests/e2e/f6-gdpr.spec.ts` + unit `tests/unit/services/reconstitution-exclusion.test.ts` (preuve CI à venir) | L1 livré (exclusion future) ; L2 invalidation cache P2 ; preuve CI/prod restante | **P0** |

## 2. Admin classe

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-AC01 Valider/rejeter inscriptions | 🟡 Partiel local | `src/app/(app)/classes/[classId]/admin/members/page.tsx`, `src/app/api/sponsorships/route.ts`, `src/app/api/memberships/[membershipId]/route.ts`, `src/lib/services/sponsorship.ts` | `tsc` + `vitest 18/18` local (state machine) ; E2E non certifié CI | Override admin ajouté (complément parrainage) ; E2E dédié à faire (run final) | P1 |
| US-AC02 Nommer co-admin | 🟡 | `src/app/(app)/classes/[classId]/admin/co-admin/page.tsx`, `src/app/api/co-admin/route.ts`, `src/app/api/co-admin/[nominationId]/route.ts` | Aucune E2E dédiée | Parcours co-admin à tester bout-en-bout | P2 |
| US-AC03 Configurer état murs | 🟡 Partiel local | `src/app/api/walls/[wallId]/transitions/route.ts`, `src/app/api/classes/[classId]/wall/route.ts`, `src/app/(app)/classes/[classId]/admin/wall/page.tsx`, `src/lib/state-machines/wall.ts` | `tsc` + `vitest` (wall state machine) local ; E2E non certifié CI | Permission enforcement ajoutée + UI admin mur ; E2E dédié à faire | P1 |
| US-AC04 Promouvoir média privé→public + floutage non-consentants | 🟡 | `src/app/api/media/[mediaId]/promote/route.ts`, `src/app/api/media/promotions/*`, `src/lib/services/media.ts`, `src/lib/services/blur.ts`, admin promotions page | E2E `tests/e2e/f5-promotion.spec.ts` prêt; CI PENDING | Floutage mock/décisionnel; confirmer règle blocage/PENDING réelle | **P0** |

## 3. Admin lycée / Admin général / Famille / Visiteur

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-AL01 Gestion lycée/famille consentements | 🟡 | `src/app/(app)/schools/[schoolId]/admin/family-consent/page.tsx`, `src/app/api/family-consent/route.ts`, `src/app/api/family-consent/[token]/route.ts` | Pas d’E2E CI dédié vert | Vérifier cycle complet admin lycée -> famille | P1 |
| US-AL02 Validation rôles (classe/école) | 🟡 | `src/app/api/role-requests/[requestId]/approve|reject/route.ts`, `src/lib/rbac.ts` | E2E `tests/e2e/f4-role-requests.spec.ts` prêt | Vérifier matrice permissions exacte | **P0** |
| US-AG01 Gouvernance globale | 🟡 | `src/lib/rbac.ts` (`isPlatformAdmin`), route admin role-requests | Partiel via f4 spec | UI admin général dédiée limitée | P1 |
| US-FAM01 Consentement famille par lien tokenisé | 🟡 Partiel local | `src/app/(app)/family-consent/[token]/page.tsx`, `src/app/api/family-consent/route.ts`, `src/app/api/family-consent/[token]/route.ts` | `tsc` + `vitest 8/8` local ; E2E `tests/e2e/fam-consent.spec.ts` ajouté (non certifié CI) | À certifier au run CI final | **P0** |
| US-VIS01 Accès public / découverte | 🟡 | `src/app/page.tsx`, `src/app/(app)/global/page.tsx`, `src/app/faq/page.tsx`, `src/app/contact/page.tsx` | Build/TS OK | Vérifier règles d’accès public exactes | P2 |

## 4. Transverses (socle)

| Sujet | Statut | Preuve (workspace) | Écart | Priorité |
|---|---|---|---|---|
| Auth (NextAuth v5 Google/GitHub/Resend) | ✅/🟡 | `src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, login page | Implémenté; login E2E réel non certifié CI | P1 |
| Test auth E2E gated | ✅ | `src/lib/auth.ts` (`ENABLE_TEST_AUTH`, provider credentials test) + fixtures `tests/e2e/fixtures/auth.ts` | Exécuté en CI (run 53028168913) | **P0** |
| RBAC serveur | 🟡 | `src/lib/rbac.ts`, `src/lib/permissions.ts` | Utilisé sur routes; audit complet permissions restant (non bloquant certification CI) | **P0** |
| RLS / contraintes DB | ✅ (Neon prod) | `prisma/rls.sql` (+ FORCE RLS, app_role), `prisma/schema.prisma` | Smoke test RLS 7/7 PASS sur Neon prod (2027-01-01) — voir `docs/d7-rls-smoke-test-report.md` | Dette: connexion owner + FORCE RLS/app_role; séparer rôle runtime dédié post-MVP | **P0 (validé)** |
| Audit log | ✅ | `src/lib/db`/services/routes + `tests/e2e/z-audit.spec.ts` | PASS CI (run 53028168913) | **P0** |
| ConsentHistory | ✅ | `prisma/schema.prisma`, `src/lib/services/consent.ts` | Exercé par flux consent E2E; PASS CI | **P0** |
| Notifications | 🟡 | `src/lib/notifications.ts`, `src/app/api/notifications/*`, page notifications | Câblage partiel | P1 |
| Rate limiting | 🟡 | `src/lib/rate-limit.ts` | Présence code; couverture routes à vérifier | P1 |
| Upload R2 signé | 🟡 | `src/lib/r2.ts`, `src/app/api/media/upload/route.ts`, mock `src/app/mock-r2/[...path]/route.ts` | Mock test prêt; prod R2 à provisionner | P1 |
| Cron jobs | 🟡 | `src/app/api/cron/[job]/route.ts`, `src/app/api/cron/daily/route.ts`, `vercel.json` | Code présent; exécution prod à vérifier | P1 |
| Tests unitaires | ✅ | `tests/unit/state-machines/consent.test.ts` (4/4) | PASS CI + local | P1 |
| Build/Typecheck | ✅ | `tsc --noEmit`, `next build` | PASS CI (run 53028168913) | **P0** |
| E2E Playwright (CA-D01..D10) | ✅ | `tests/e2e/*.spec.ts` + fixtures + `playwright.config.ts` + CI workflow | PASS CI (run 53028168913) | **P0** |

## 5. Écarts prioritaires (à traiter par delta)

### P0 (bloquants go-live)
1. ~~Certifier D6 en CI~~ — ✅ fait (run 53028168913, SHA `796d08a`).
2. ~~Prouver RLS en prod~~ — ✅ fait (7/7 PASS, Neon prod, 2027-01-01). Dette: rôle runtime dédié post-MVP.
3. **Vérifier bout-en-bout consentement famille** (US-FAM01) (E2E dédié recommandé).
4. **Droit à l’effacement / RGPD opérationnel** (US-E10) : confirmer implémentation ou ajouter delta minimal.
5. **Provisionnement prod + checklist D7** (`docs/d7-go-live-checklist.md`) avant go-live.

### P1
- UX recherche/adhésion/modération à valider manuellement.
- Notifications et rate-limit couverture complète.
- Reconstitution: clarifier niveau MVP (mock) vs V2.

### P2
- Vote professeurs (US-E06) si absent.
- Co-admin parcours complet E2E.
- Tagging IA au-delà du mock.

## 6. Protocole de mise à jour
- Mettre à jour cette matrice après chaque run CI / PR.
- Toute ligne P0 non ✅ = blocage D7.
- Tout changement schema requis par un écart = delta Prisma + RLS + tests + validation OpenCode.


## Mise à jour 2027-01-01 (consolidation D7/S2)

- Roadmap locale implémentée (CI gelé) : US-FAM01, US-E07, US-E08, US-AC01/AC03 = **partiels locaux, non certifiés CI**.
- D6 courant : run `53183628478` (SHA `d07da75`) **9/10 FAIL (f3 seul)**. Historique vert `53028168913` périmé.
- S2 : audit statique documenté (voir `docs/d7-rls-smoke-test-report.md`) ; 3 points de vigilance consignés.
- Aucune ligne ne doit être marquée "vert CI" sans URL de run final.
