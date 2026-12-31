> ⚠️ **DOCUMENT SUPERSEDED — RÉFÉRENCE PRODUIT UNIQUEMENT**
>
> Ce document décrit la **vision produit** de REVIVRE (personas, user stories, promesses/anti-promesses).
> Il **ne pilote pas** l'implémentation.
>
> **Source de vérité technique** : le workspace actuel (MVP implémenté), validé localement en D5 :
> `prisma validate` ✅, `npx tsc --noEmit` ✅, `npx vitest run` ✅ (4/4), `npx next build` ✅.
> **Certification E2E CI (D6)** : préparée, preuve CI PENDING (go-live bloqué tant que non certifiée).
>
> - Toute divergence entre ce document et le workspace se traite **par delta**, jamais par réécriture.
> - La section « Mission for Architect » d'origine est **obsolète** (voir §9).
> - La couverture US réelle est suivie dans `docs/US_COVERAGE_MATRIX.md`.
> - Tout changement de schema doit passer par un **delta validé** (diff Prisma + impact RLS + migrations + tests + preuve CI).
>
> **Décision de référence** : « Garder l'architecture existante » (validée OpenCode, 2026-12-30).

# REVIVRE — Spécification produit (référence figée)

**Version** : 1.0 (référence)  
**Statut** : Référence produit — superseded by existing MVP  
**Nom de code** : lycena

## 1. Vision produit

> **REVIVRE** permet aux anciens élèves d'un lycée de se retrouver autour de murs collaboratifs (photos, vidéos, souvenirs), puis de générer une **reconstitution de classe** — **uniquement avec les personnes consentantes** — sans jamais recourir au deepfake.

**Promesse** : *"Retrouve ta classe. Revois ton prof. Sans jamais trahir personne."*  
**Anti-promesse** : pas de deepfake, pas de personne non consentante, pas de contenu volé.

## 2. Stack réelle (workspace actuel, source de vérité)
- Next.js 14 (App Router), TypeScript, Tailwind, composants UI
- Neon PostgreSQL + Prisma
- NextAuth v5 (Google/GitHub/Resend) + provider test E2E gated `ENABLE_TEST_AUTH`
- Cloudflare R2 (upload signé / mock test route)
- Polling (pas de WebSocket en MVP)
- Vitest + Playwright (D6 préparé)
- Vercel (déploiement cible), cron daily

## 3. Personas

| Persona | Objectifs | Contraintes |
|---|---|---|
| Élève (membre) | Retrouver sa classe, partager souvenirs, participer à la reconstitution | Consentement granulaire, validation/parrainage |
| Admin classe | Valider inscriptions, modérer, gérer murs/promotions | Périmètre classe, rôle tracé |
| Admin lycée | Gérer lycée/classes/profs, valider rôles | Rôle demandé/validé |
| Admin général | Gouvernance globale, modération/RGPD | Actions auditées |
| Famille / ayant droit | Donner/refuser consentement pour personne décédée | Token/lien, traçabilité |
| Visiteur | Découvrir / demander accès | Accès limité |

## 4. User stories (référence)

### 4.1 Élève
| ID | User story | Priorité |
|---|---|---|
| US-E01 | Rechercher mon lycée et ma classe (ville + lycée + année + nom) | Must |
| US-E02 | M'inscrire avec validation/parrainage (2 membres validés) | Must |
| US-E03 | Gérer mes consentements granulaires (image, vidéo, mur public, reconstitution) | Must |
| US-E04 | Uploader photos/vidéos sur le mur privé de ma classe | Must |
| US-E05 | Voir les suggestions de tags IA et les valider/rejeter | Must |
| US-E06 | Voter pour le(s) professeur(s) à inclure | Should |
| US-E07 | Voir la reconstitution et la partager si autorisée | Must |
| US-E08 | Signaler un contenu problématique | Must |
| US-E09 | Demander à devenir admin classe | Should |
| US-E10 | Exercer mon droit à l'effacement | Must |

### 4.2 Admin classe
| ID | User story | Priorité |
|---|---|---|
| US-AC01 | Valider ou rejeter les inscriptions / parrainages | Must |
| US-AC02 | Nommer un co-admin | Should |
| US-AC03 | Configurer l'état/visibilité des murs | Must |
| US-AC04 | Promouvoir un média privé vers mur public avec contrôle consentement/floutage | Must |

### 4.3 Admin lycée / général / famille / visiteur (référence)
| ID | User story | Priorité |
|---|---|---|
| US-AL01 | Gérer classes/professeurs du lycée | Must |
| US-AL02 | Valider demandes de rôle admin classe | Must |
| US-AG01 | Gouvernance globale / validation admin lycée | Must |
| US-FAM01 | Traiter une demande de consentement famille (lien tokenisé) | Must |
| US-VIS01 | Consulter l’espace public / recherche | Should |

## 5. Exigences non fonctionnelles (référence)
- Consentement granulaire, opt-in, révocable, traçable.
- Refus définitif sur reconstitution IA (pas de re-proposition).
- IA suggère, humain valide (pas d’identification automatique imposée).
- Anti-deepfake : pas de voix synthétique, pas de lip-sync, pas de visage généré ex nihilo.
- Actions sensibles auditées (`AuditLog`).
- RGPD : effacement, minimisation, traçabilité.
- RLS/contrôles d’accès côté serveur.

## 6. Modèle de consentement (référence)
Types (implémentation existante à confirmer via schema): reconstitution image/vidéo, publication mur classe/public (ou équivalents). Chaque changement doit être historisé (`ConsentHistory`) et audité.

## 7. Gouvernance des rôles (référence)
- Rôles demandés, validés, tracés (`RoleRequest` / `RoleAssignment`).
- Périmètre classe/école/global.
- Co-admin classe possible.

## 8. Modération
- Signalement -> file modération -> action admin -> logs.
- Promotion publique bloquée/PENDING si consentements insuffisants.

## 9. Section « Mission for Architect » — OBSOLÈTE

> **Obsolète / superseded.** La mission greenfield (nouveau schema Prisma, nouvelle structure, réécriture auth) est abandonnée car incompatible avec le MVP existant validé D5.
>
> **À ne pas utiliser** :
> - schema Prisma greenfield proposé dans les anciennes versions du livrable
> - structure `server/actions` / `pnpm` greenfield
> - auth Credentials+Email en remplacement de l’existant
>
> **À utiliser** :
> - ce document comme référence produit
> - `docs/US_COVERAGE_MATRIX.md` pour le pilotage réel
> - deltas validés OpenCode pour tout changement

## 10. Documents liés
- `docs/US_COVERAGE_MATRIX.md` — couverture US réelle (workspace)
- `docs/mvp-validation-report.md` — validation D5/D6
- `docs/d6-ci-certification.md` — procédure certification CI
- `docs/d7-go-live-checklist.md` — go-live bloquant (D6 certifié requis)
- `prisma/schema.prisma` — source de vérité DB
- `prisma/rls.sql` — RLS
