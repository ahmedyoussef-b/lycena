# REVIVRE — Matrice de couverture User Stories → MVP existant

**Version** : 1.3 (certification CI D6)  
**Date** : 2027-01-02  
**Source de vérité** : workspace `cmy9dfjhx0007o72x743m0iuf` (inspection routes/services/tests/schema)  
**Validation locale** : `tsc --noEmit` ✅, `vitest 18/18` ✅, `next build` ✅  
**Certification D6** : ✅ **CERTIFIÉ CI** — https://github.com/ahmedyoussef-b/lycena/actions/runs/53244829577 (SHA `517bb57`, 13/13 E2E PASS)

## Légende
- ✅ Couvert / certifié (preuve CI ou code+test)
- ⚠️ Partiel (implémenté partiellement / preuve incomplète / UX à valider)
- ❌ Manquant
- ⏭️ Hors MVP

**P0** bloque go-live D7. **P1** MVP critique. **P2** amélioration.

## 1. Élève (membre)

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-E01 Rechercher lycée + classe | ⚠️ | `src/app/(app)/search/page.tsx`, layout app | Build/TS OK; pas de preuve E2E CI | Vérifier filtres ville/lycée/année/nom + UX complète | P1 |
| US-E02 Inscription + parrainage 2 membres | ✅ Certifié CI | `src/app/api/memberships/route.ts`, `src/app/api/sponsorships/route.ts`, `src/lib/services/sponsorship.ts` | `tests/e2e/f1-membership.spec.ts` (run `53244829577`) | — | **P0** |
| US-E03 Consentements granulaires (4 types) | ✅ Certifié CI | `src/app/(app)/settings/consents/page.tsx`, `src/app/api/consents/route.ts`, `src/lib/services/consent.ts` | `tests/e2e/f2-consent.spec.ts` (2/2, run `53244829577`) | — | **P0** |
| US-E04 Upload photos/vidéos mur privé | ✅ Certifié CI | `src/app/api/media/upload/route.ts`, `src/app/api/media/[mediaId]/finalize/route.ts`, `src/lib/services/media.ts` | `tests/e2e/f3-media.spec.ts` CA-D05 (run `53244829577`) | UX progression/limites vidéo à valider manuellement | P1 |
| US-E05 Suggestions tags IA + validation humaine | ⚠️ | `src/app/api/media/[mediaId]/tags/route.ts`, `src/lib/face-detection.ts` (mock) | Pas d’E2E dédié | Détection mock MVP; validation humaine à confirmer bout-en-bout | P2 |
| US-E06 Voter pour professeurs à inclure | ❌/⚠️ | Modèle/schema présent (`Teacher*`) mais pas de route/UI vote explicite confirmée | Aucune preuve | Fonctionnalité vote profs non confirmée côté UI/API | P2 |
| US-E07 Reconstitution classe (photo/vidéo souvenir) | ✅ Certifié CI | `src/lib/reconstitution.ts`, `src/lib/services/reconstruction.ts`, `src/app/api/reconstitutions/*` | `tests/e2e/reconstruction.spec.ts` (run `53244829577`) | Mock only (MVP) | P1 |
| US-E08 Signaler contenu / modération | ✅ Certifié CI | `src/app/api/media/[mediaId]/report/route.ts`, `src/app/api/moderation/*`, UI modération | `tests/e2e/f3-media.spec.ts` CA-D06 (run `53244829577`) | SLA/escalade/vue reports dédiée restent P2 | P1 |
| US-E09 Demander à devenir admin classe | ✅ Certifié CI | `src/app/api/role-requests/*`, `src/app/(app)/admin/role-requests/page.tsx` | `tests/e2e/f4-role-requests.spec.ts` (run `53244829577`) | — | P2 |
| US-E10 Droit à l'effacement + export | ✅ Certifié CI | `src/app/api/account/route.ts` (DELETE), `src/app/api/account/export/route.ts` (GET), `src/lib/services/account-gdpr.ts` | `tests/e2e/f6-gdpr.spec.ts` (run `53244829577`) | L2 invalidation cache P2 (si artefacts persistés) | **P0** |

## 2. Admin classe

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-AC01 Valider/rejeter inscriptions | ✅ Certifié CI | `src/app/(app)/classes/[classId]/admin/members/page.tsx`, `src/app/api/sponsorships/route.ts`, `src/app/api/memberships/[membershipId]/route.ts` | `tests/e2e/f1-membership.spec.ts` + `f4-role-requests.spec.ts` (run `53244829577`) | Override admin ajouté (complément parrainage) | P1 |
| US-AC02 Nommer co-admin | ⚠️ | `src/app/(app)/classes/[classId]/admin/co-admin/page.tsx`, `src/app/api/co-admin/*` | Aucune E2E dédiée | Parcours co-admin à tester bout-en-bout | P2 |
| US-AC03 Configurer état murs | ✅ Certifié CI | `src/app/api/walls/[wallId]/transitions/route.ts`, `src/app/api/classes/[classId]/wall/route.ts` | `tests/unit/state-machines/*` + couverture CI intégrée (run `53244829577`) | E2E UI dédiée optionnelle | P1 |
| US-AC04 Promouvoir média privé→public + floutage non-consentants | ✅ Certifié CI | `src/app/api/media/[mediaId]/promote/route.ts`, `src/lib/services/media.ts`, `src/lib/services/blur.ts` | `tests/e2e/f5-promotion.spec.ts` (run `53244829577`) | Floutage mock/décisionnel MVP | **P0** |

## 3. Admin lycée / Admin général / Famille / Visiteur

| US ID | Statut | Route/Service existant (réel) | Test/Preuve | Écart | Priorité |
|---|---|---|---|---|---|
| US-AL01 Gestion lycée/famille consentements | ✅ Certifié CI | `src/app/(app)/schools/[schoolId]/admin/family-consent/page.tsx`, `src/app/api/family-consent/*` | `tests/e2e/fam-consent.spec.ts` (run `53244829577`) | — | P1 |
| US-AL02 Validation rôles (classe/école) | ✅ Certifié CI | `src/app/api/role-requests/[requestId]/approve|reject/route.ts`, `src/lib/rbac.ts` | `tests/e2e/f4-role-requests.spec.ts` (run `53244829577`) | — | **P0** |
| US-AG01 Gouvernance globale | ⚠️ | `src/lib/rbac.ts` (`isPlatformAdmin`), route admin role-requests | Partiel via f4 spec | UI admin général dédiée limitée | P1 |
| US-FAM01 Consentement famille par lien tokenisé | ✅ Certifié CI | `src/app/(app)/family-consent/[token]/page.tsx`, `src/app/api/family-consent/*` | `tests/e2e/fam-consent.spec.ts` (2/2, run `53244829577`) | — | **P0** |
| US-VIS01 Accès public / découverte | ⚠️ | `src/app/page.tsx`, `src/app/(app)/global/page.tsx`, `src/app/faq/page.tsx` | Build/TS OK | Vérifier règles d’accès public exactes | P2 |

## 4. Transverses (socle)

| Sujet | Statut | Preuve (workspace) | Écart | Priorité |
|---|---|---|---|---|
| Auth (NextAuth v5 Google/GitHub/Resend) | ✅/⚠️ | `src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts` | Implémenté; login OAuth réel non certifié E2E CI (test-auth utilisé en CI) | P1 |
| Test auth E2E gated | ✅ | `src/lib/auth.ts` (`ENABLE_TEST_AUTH`) + fixtures `tests/e2e/fixtures/auth.ts` | Exécuté en CI (run 53244829577) | **P0** |
| RBAC serveur | ✅/⚠️ | `src/lib/rbac.ts`, `src/lib/permissions.ts` | Utilisé sur routes; audit complet permissions restant (non bloquant) | **P0** |
| RLS / contraintes DB | ✅ (Neon prod) | `prisma/rls.sql` (+ FORCE RLS, app_role), `src/lib/db.ts` | Smoke test RLS 7/7 PASS sur Neon prod (2027-01-01) + CI applique RLS | Dette: rôle runtime dédié non-owner post-MVP | **P0 (validé)** |
| Audit log | ✅ Certifié CI | services/routes + `tests/e2e/z-audit.spec.ts` | PASS CI (run 53244829577) | **P0** |
| ConsentHistory | ✅ | `prisma/schema.prisma`, `src/lib/services/consent.ts` | Exercé par flux consent E2E; PASS CI | **P0** |
| Notifications | ⚠️ | `src/lib/notifications.ts`, `src/app/api/notifications/*` | Câblage partiel | P1 |
| Rate limiting | ⚠️ | `src/lib/rate-limit.ts` | Présence code; couverture routes à vérifier | P1 |
| Upload R2 signé | ⚠️ | `src/lib/r2.ts`, `src/app/api/media/upload/route.ts` | Mock test OK; prod R2 à provisionner | P1 |
| Cron jobs | ⚠️ | `src/app/api/cron/[job]/route.ts`, `vercel.json` | Code présent; exécution prod à vérifier | P1 |
| Tests unitaires | ✅ | `tests/unit/*` | PASS CI (18/18) | P1 |
| Build/Typecheck | ✅ | `tsc --noEmit`, `next build` | PASS CI (run 53244829577) | **P0** |
| E2E Playwright (CA-D01..D10) | ✅ Certifié CI | `tests/e2e/*.spec.ts` + CI workflow | PASS CI (13/13, run 53244829577) | **P0** |

## 5. Écarts prioritaires (post-D6)

### P0 (bloquants go-live D7)
1. ~~Certifier D6 en CI~~ — ✅ fait (run 53244829577, SHA `517bb57`).
2. ~~Prouver RLS en prod (smoke)~~ — ✅ fait (7/7 PASS, Neon prod, 2027-01-01). Dette: rôle runtime dédié post-MVP.
3. ~~US-FAM01 / CA-D04~~ — ✅ certifié CI (run 53244829577).
4. ~~US-E10 RGPD~~ — ✅ certifié CI (run 53244829577).
5. **Provisionnement prod + checklist D7** (`docs/d7-go-live-checklist.md`) avant go-live.

### P1
- UX recherche/adhésion/modération à valider manuellement.
- Notifications et rate-limit couverture complète.
- Reconstitution: clarifier niveau MVP (mock) vs V2.
- Nettoyer le `detail` temporaire 500 dans `src/app/api/reconstitutions/route.ts`.

### P2
- Vote professeurs (US-E06) si absent.
- Co-admin parcours complet E2E.
- Tagging IA au-delà du mock.

## 6. Protocole de mise à jour
- Mettre à jour cette matrice après chaque run CI / PR.
- Toute ligne P0 non ✅ = blocage D7.
- Tout changement schema requis par un écart = delta Prisma + RLS + tests + validation OpenCode.

## Mise à jour 2027-01-02 (D6 certifié)

- D6 certifié : run `53244829577` (SHA `517bb57`) **13/13 E2E PASS**.
- US-FAM01, US-E07, US-E08, US-AC01/AC03, US-E10, US-E02, US-E03, US-E04, US-E09, US-AC04, US-AL01, US-AL02 marquées ✅ certifiées CI.
- RLS smoke Neon prod : 7/7 PASS (2027-01-01).
- Restent P0 D7 : provisioning/smoke prod/S2 runtime.
