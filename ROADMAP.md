# ROADMAP — lycena (REVIVRE)

## Phase 0 — Genesis (Semaine 0-1)
**Objectif** : Fondations techniques, environnement prêt.

- [ ] Créer projet Next.js 14 (App Router) + TypeScript
- [ ] Configurer Tailwind CSS + Shadcn/UI
- [ ] Provisionner Neon (PostgreSQL EU) + `DATABASE_URL` / `DIRECT_URL`
- [ ] Initialiser Prisma + schéma (`prisma/schema.prisma`) + migration + RLS (`prisma/rls.sql`)
- [ ] Configurer NextAuth v5 + Prisma Adapter (OAuth Google + magic link Resend)
- [ ] Provisionner Cloudflare R2 (bucket médias) + variables d'env
- [ ] Configurer Vercel (Hobby) + déploiement preview
- [ ] Mettre en place Upstash Redis (rate limiting)
- [ ] Rédiger la charte éthique v1
- [ ] Créer le dépôt + CI (lint, typecheck, tests)

**Livrable** : `main` déployé, schéma migré, auth fonctionnelle.

## Phase 1 — Auth & Onboarding (Semaine 2-3)
**Objectif** : Un utilisateur peut s'inscrire, rechercher sa classe, demander à rejoindre.

- [ ] Pages : accueil, recherche lycée → classe
- [ ] Inscription NextAuth (Google + magic link)
- [ ] Création profil (nom, année promo, prof principal)
- [ ] Workflow `ClassMembership` PENDING → parrainage 2 membres ACTIVE → ACTIVE
- [ ] Notifications (in-app + email Resend)
- [ ] Seed : 1 lycée pilote, 1 classe pilote, 5 membres de démo

**Livrable** : un utilisateur peut rejoindre une classe pilote et devenir ACTIVE.

## Phase 2 — Consentements (Semaine 3-4)
**Objectif** : Le cœur éthique du produit.

- [ ] Page "Mes consentements" (4 cases opt-in)
- [ ] Machine à états Consent (PENDING → CONSENTED/REFUSED/REVOKED + cas famille/décédé)
- [ ] Logs d'audit (date, IP, user-agent) + `consent_history`
- [ ] Révocation + régénération des reconstitutions futures
- [ ] Formulaire ayants droit (upload preuve, magic link famille)

**Livrable** : un membre gère ses 4 consentements, un ayant droit peut consentir.

## Phase 3 — Murs & Médias (Semaine 4-6)
**Objectif** : Le mur collaboratif privé fonctionne.

- [ ] Mur `CLASS_PRIVATE` (upload R2, compression client, thumbnails)
- [ ] Détection visages (InsightFace local MVP) → suggestions
- [ ] Validation humaine des tags (UI suggestion + accepter/rejeter)
- [ ] Commentaires, timeline (polling 10-15 s)
- [ ] Modération de base (signalement, admin classe)
- [ ] Upload vidéos (limite taille)

**Livrable** : un membre uploade, tagge, commente sur le mur privé.

## Phase 4 — Gouvernance (Semaine 6-7)
**Objectif** : Les rôles sont demandés, validés, tracés.

- [ ] Workflow `RoleRequest` (ADMIN_CLASSE → validé admin lycée ; ADMIN_LYCEE → validé admin général)
- [ ] UI files d'attente admin (classe, lycée, général)
- [ ] Co-admin (nomination directe, révocation)
- [ ] Anti-abus (1 demande active, délai 7 j, expiration 30 j)
- [ ] Nomination d'office + droit de refus 7 j
- [ ] Succession (inactivité > 6 mois)

**Livrable** : gouvernance à 3 niveaux opérationnelle.

## Phase 5 — Murs publics & Lycée (Semaine 7-8)
**Objectif** : Les 4 murs hiérarchisés fonctionnent.

- [ ] Mur `CLASS_PUBLIC` (activation, visibilité LYCEE_ONLY/SITE_PUBLIC/LINK_ONLY)
- [ ] Mur `SCHOOL` (contrôlé admin lycée, propositions admin classe)
- [ ] Mur `GLOBAL` (contrôlé admin général, lecture seule visiteur)
- [ ] Machine à états Wall + `wall_state_changes`
- [ ] Promotion/rétrogradation média + floutage auto non-consentants
- [ ] Supervision admin lycée sur mur classe public

**Livrable** : 4 murs opérationnels avec états.

## Phase 6 — Reconstitution (Semaine 8-10)
**Objectif** : Le "wow effect" éthique.

- [ ] Sélection élèves CONSENTED + professeurs consentis
- [ ] Génération photo de classe reconstituée (Replicate/local selon budget)
- [ ] Exclusion automatique des non-consentis (pas de placeholder)
- [ ] Workflow validation admin classe (PENDING_VALIDATION → PUBLISHED)
- [ ] Export photo haute résolution (R2 signed URL)
- [ ] Notification membres inclus + ayants droit
- [ ] (Option) ChromaDB : indexation vecteurs médias

**Livrable** : reconstitution photo générée, validée, publiée.

## Phase 7 — RGPD & Conformité (Semaine 10-11)
**Objectif** : Conformité légale complète.

- [ ] Droit à l'effacement (suppression compte → régénération reconstitutions futures)
- [ ] Export données utilisateur (JSON)
- [ ] Registre des traitements (admin général)
- [ ] Politique de rétention (30 j médias, 12 mois logs)
- [ ] Audit logs consultables (admin général)
- [ ] Charte éthique versionnée + réacceptation

**Livrable** : conformité RGPD validée, audit trail complet.

## Phase 8 — MVP Launch (Semaine 11-12)
**Objectif** : Lancement sur une promo pilote.

- [ ] Tests E2E (Playwright) sur les 10 critères d'acceptation CA-01..CA-10
- [ ] Audit accessibilité (WCAG 2.1 AA)
- [ ] Performance (LCP < 2 s, upload < 5 s)
- [ ] Seed promo pilote
- [ ] Monitoring (Vercel Analytics, Sentry Free)
- [ ] Support (FAQ, contact)

**Livrable** : MVP en production, promo pilote active.

## Phase 9 — V2 (Post-MVP)
- [ ] Reconstitution vidéo souvenir (5-15 s, animation légère, pas de deepfake)
- [ ] Temps réel Ably Free
- [ ] Modération IA (API cloud)
- [ ] Album PDF
- [ ] Événement retrouvailles (RSVP)

## Dépendances critiques

```text
Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8
                ↘ Phase 2 (consentements) bloque Phase 6 (reconstitution)
                ↘ Phase 3 (médias) bloque Phase 5 (murs publics)
                ↘ Phase 4 (gouvernance) bloque Phase 5 (supervision)
```

## Risques & parades

| Risque | Phase | Parade |
|---|---|---|
| Quota Vercel CPU (4 CPU-h) | 3, 6 | IA lourde hors Vercel (local/Replicate) |
| Coût Replicate (génération image) | 6 | Budget V2, fallback local |
| Adoption faible | 8 | Promo pilote + ambassadeurs |
| Contentieux RGPD | 2, 7 | Consentements granulaires + logs + RLS |
| Deepfake accidentel | 6 | Interdiction par design (pas de voix/lip-sync) |
