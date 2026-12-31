# LIVRABLE B — Modèle de données SQL complet (Neon)

**Projet** : REVIVRE (reconstitution de classes de lycée)  
**Version** : 1.0 — MVP  
**Date** : 2026-12-30  
**Stack** : Next.js (App Router) + Neon (PostgreSQL) + Prisma + NextAuth v5 + Cloudflare R2 + Vercel  
**Statut** : Prêt pour revue / implémentation

---

## 0. Périmètre et artefacts

Ce livrable couvre le **modèle de données complet MVP** (V1) aligné sur le Livrable A.

| Artefact | Chemin | Rôle |
|---|---|---|
| Schéma Prisma (source de vérité) | `prisma/schema.prisma` | Modèles, enums, relations, index Prisma |
| Migration SQL initiale (générée) | `prisma/migrations/0001_init/migration.sql` | DDL PostgreSQL complet (enums, tables, FK, index) |
| RLS + contraintes métier | `prisma/rls.sql` | Politiques RLS Neon, fonctions helper, triggers, index uniques partiels |
| Seed de démonstration | `prisma/seed.ts` | Données de démo (lycée, classe, membres, consentements, média, reconstitution) |
| Ce document | `docs/livrable-b-modele-donnees.md` | Spécification et justification |

**Commande de génération de migration (référence)** :
```bash
npx prisma migrate dev --name init
# puis appliquer les politiques RLS / contraintes complémentaires :
psql "$DIRECT_URL" -f prisma/rls.sql
```

> Note Neon : utiliser `DATABASE_URL` (poolé) pour l'app et `DIRECT_URL` (direct) pour les migrations.

---

## 1. Principes de conception

1. **Consentement granulaire et traçable** : 4 types de consentement distincts, historique immuable (`consent_history`), statut définitif pour `REFUSED` / `DECEASED_NO_CONSENT`.
2. **Gouvernance sans héritage** : les rôles sont des `RoleRequest` validées puis des `RoleAssignment` scopées (classe/lycée/plateforme), jamais héritées.
3. **Murs hiérarchisés** : 4 types de murs avec machine d'état (`ACTIVE/READ_ONLY/DISABLED/ARCHIVED`) et visibilité contrôlée.
4. **Reconstitution éthique** : seuls les participants `CONSENTED` sont inclus ; les exclus sont enregistrés explicitement avec raison (`reconstruction_participants`).
5. **Auditabilité** : actions sensibles journalisées (`audit_logs`, `moderation_actions`, `wall_state_changes`, `consent_history`).
6. **RGPD by design** : séparation des données d'identité, soft-delete utilisateur (`isDeleted/deletedAt`), traçabilité IP/user-agent sur consentements, possibilité d'export/effacement.
7. **RLS natif PostgreSQL (Neon)** : isolation par session (`app.user_id`, `app.is_platform_admin`) + helpers SQL SECURITY DEFINER.

---

## 2. Vue d'ensemble du modèle (domaines)

| Domaine | Tables | Objectif |
|---|---|---|
| Auth / identité | `users`, `accounts`, `sessions`, `verification_tokens` | NextAuth v5 + profil utilisateur |
| Référentiel scolaire | `schools`, `classes`, `class_memberships`, `sponsorships` | Lycées, classes, inscriptions, parrainage |
| Consentements | `consents`, `consent_history`, `teachers`, `class_teachers`, `teacher_consents`, `family_consent_requests` | Consentements élèves/profs/ayants droit |
| Gouvernance | `role_requests`, `role_assignments` | Demandes/attributions de rôles, anti-abus |
| Murs & contenu | `walls`, `wall_state_changes`, `media`, `media_wall_placements`, `comments` | Murs, publication, promotion/rétrogradation |
| IA / tags | `face_detections`, `media_tag_suggestions`, `media_tags` | Détection visages (suggestion), validation humaine |
| Reconstitution | `reconstructions`, `reconstruction_participants`, `teacher_votes` | Génération, sélection, traçabilité des inclus/exclus |
| Modération | `reports`, `moderation_actions` | Signalements, décisions, escalade |
| Plateforme | `audit_logs`, `notifications`, `ethics_charter_versions`, `charter_acceptances` | Audit, notifications, charte |

**Total** : 29 tables métier + 4 tables NextAuth = 33 tables, 29 enums.

---

## 3. Schéma Prisma (complet)

> Source de vérité : `prisma/schema.prisma` (à utiliser pour `prisma migrate` / `prisma generate`).

### 3.1 Enums (machines à états)

| Enum | Valeurs | Règle Livrable A |
|---|---|---|
| `MembershipStatus` | `PENDING`, `ACTIVE`, `SUSPENDED`, `LEFT` | US-E02 |
| `SponsorshipStatus` | `PENDING`, `APPROVED`, `REJECTED` | US-E02 (2 parrains) |
| `ConsentType` | `IMAGE_RECONSTITUTION`, `VIDEO_RECONSTITUTION`, `PUBLIC_WALL`, `SCHOOL_WALL` | R-C01 |
| `ConsentStatus` | `PENDING`, `CONSENTED`, `REFUSED`, `REVOKED`, `DECEASED_FAMILY_CONSENTED`, `DECEASED_NO_CONSENT`, `UNREACHABLE` | R-C01..C06, §6.1 |
| `RoleType` | `ADMIN_CLASS`, `ADMIN_SCHOOL` | R-G02, R-G03 |
| `RoleRequestStatus` | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `EXPIRED` | §6.2, R-G06 |
| `RoleName` | `ADMIN_CLASS`, `CO_ADMIN_CLASS`, `ADMIN_SCHOOL`, `CO_ADMIN_SCHOOL`, `ADMIN_GENERAL` | R-G01..G05 |
| `RoleAssignmentStatus` | `ACTIVE`, `REVOKED`, `DECLINED`, `EXPIRED` | R-G07, R-G08 |
| `WallType` | `CLASS_PRIVATE`, `CLASS_PUBLIC`, `SCHOOL`, `GLOBAL` | R-M01 |
| `WallState` | `ACTIVE`, `READ_ONLY`, `DISABLED`, `ARCHIVED` | R-M02, §6.3 |
| `WallVisibility` | `LYCEE_ONLY`, `SITE_PUBLIC`, `LINK_ONLY`, `DISABLED` | R-M03 |
| `MediaStatus` | `UPLOADED`, `PENDING_MODERATION`, `APPROVED`, `PUBLISHED`, `REJECTED`, `FLAGGED`, `REMOVED` | §6.5, R-MOD01 |
| `ReconstructionType` | `PHOTO`, `VIDEO_SOUVENIR` | R-R01, V1/V2 |
| `ReconstructionStatus` | `DRAFT`, `PENDING_VALIDATION`, `VALIDATED`, `PUBLISHED`, `ARCHIVED`, `REJECTED` | §6.4 |
| `ReportStatus` | `OPEN`, `IN_REVIEW`, `RESOLVED`, `DISMISSED`, `ESCALATED` | R-MOD02 |
| `AuditAction` | `CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE`, `LOGIN`, `EXPORT`, `CONSENT_CHANGE`, `ROLE_CHANGE`, `MODERATION`, `WALL_CHANGE`, `RECONSTRUCTION`, `RGPD_ERASURE` | CA-09 |

### 3.2 Tables principales (résumé)

#### Identité / Auth
- **`users`** : identité applicative + profil (nom/prénom), `isPlatformAdmin`, soft-delete (`isDeleted`, `deletedAt`). Compatible NextAuth.
- **`accounts`, `sessions`, `verification_tokens`** : schéma standard NextAuth Prisma Adapter.

#### Référentiel scolaire
- **`schools`** : lycée (`name`, `city`, `postalCode`, `country`, `slug` unique).
- **`classes`** : classe (`schoolId`, `name`, `promoYear`, `slug`) ; unicité `(schoolId, promoYear, slug)`.
- **`class_memberships`** : appartenance utilisateur↔classe, statut, preuve (`proofText` = nom prof principal), dates.
- **`sponsorships`** : parrainage d'une inscription (`targetMembershipId`, `sponsorUserId`, `APPROVED/REJECTED`) ; contrainte unique par parrain/cible.

#### Consentements
- **`consents`** : 1 ligne par utilisateur et type de consentement (4 max/utilisateur) ; statut + IP/user-agent/version/source/horodatage.
- **`consent_history`** : journal immuable des changements (old/new status, actor, IP, UA, note).
- **`teachers`** : référentiel professeurs du lycée (`lifeStatus`).
- **`class_teachers`** : rattachement prof↔classe (principal/matière/année).
- **`teacher_consents`** : consentement professeur (direct ou famille) + référence document justificatif.
- **`family_consent_requests`** : workflow ayant droit (token hashé, expiration, preuve, décision, document signé).

#### Gouvernance
- **`role_requests`** : demande de rôle (motif obligatoire), portée classe/lycée, statut, décision motivée, expiration.
- **`role_assignments`** : attribution effective (admin/co-admin/admin général), portée, révocation, fenêtre de refus (nomination d'office).

#### Murs & médias
- **`walls`** : mur par type et portée (classe/lycée/global), état + visibilité.
- **`wall_state_changes`** : trace chaque transition d'état/visibilité (qui, quand, avant/après, motif).
- **`media`** : fichier R2 (original + variante publique/floutée + thumbnail), statut modération, visibilité, métadonnées.
- **`media_wall_placements`** : publication d'un média sur un mur (promotion/rétrogradation, pin, visibilité).
- **`comments`** : commentaires sur média.
- **`face_detections`** : détections de visages (bbox, confidence) — **pas d'identification automatique**.
- **`media_tag_suggestions`** : suggestions IA (user/teacher) avec score, validation humaine obligatoire.
- **`media_tags`** : tags confirmés.

#### Reconstitution
- **`reconstructions`** : job de reconstitution (PHOTO/VIDEO_SOUVENIR), statut, output R2, versioning (`parentReconstructionId`).
- **`reconstruction_participants`** : liste explicite des participants inclus/exclus + `consentStatusAtGen` + `exclusionReason`.
- **`teacher_votes`** : vote des membres pour les professeurs à inclure.

#### Modération / plateforme
- **`reports`** : signalements (média/commentaire/utilisateur/reconstitution).
- **`moderation_actions`** : actions de modération tracées.
- **`audit_logs`** : journal global des actions sensibles.
- **`notifications`** : notifications in-app.
- **`ethics_charter_versions` / `charter_acceptances`** : versioning charte + acceptation tracée.

---

## 4. Contraintes d'intégrité

### 4.1 Contraintes Prisma / SQL (structurelles)

| Contrainte | Table(s) | Détail |
|---|---|---|
| PK CUID | toutes | `id text PRIMARY KEY` (CUID) |
| Unicité email | `users` | `email UNIQUE` |
| NextAuth unique | `accounts`, `sessions`, `verification_tokens` | `(provider, providerAccountId)`, `sessionToken`, `(identifier, token)` |
| Unicité lycée | `schools` | `slug UNIQUE` |
| Unicité classe | `classes` | `(schoolId, promoYear, slug) UNIQUE` |
| Unicité membre/classe | `class_memberships` | `(classId, userId) UNIQUE` |
| Unicité parrainage | `sponsorships` | `(targetMembershipId, sponsorUserId) UNIQUE` |
| Unicité consentement | `consents` | `(userId, type) UNIQUE` (4 types = 4 lignes max) |
| Unicité consentement prof | `teacher_consents` | `teacherId UNIQUE` |
| Unicité vote prof | `teacher_votes` | `(classId, voterUserId, teacherId) UNIQUE` |
| Unicité placement média | `media_wall_placements` | `(mediaId, wallId) UNIQUE` |
| Unicité tag confirmé | `media_tags` | `(mediaId, targetType, userId, teacherId) UNIQUE` |
| Unicité participant reconstitution | `reconstruction_participants` | `(reconstructionId, participantType, userId, teacherId) UNIQUE` |
| Unicité acceptation charte | `charter_acceptances` | `(userId, charterId) UNIQUE` |
| FK suppressions | toutes relations | `Cascade` pour données dépendantes (membres, consentements, placements), `Restrict/SetNull` pour audit/créateurs |

### 4.2 Contraintes métier complémentaires (SQL)

Définies dans `prisma/rls.sql` :

| Contrainte | Règle | Implémentation |
|---|---|---|
| 1 admin classe actif max | R-G05 | index unique partiel `role_assignments(classId) WHERE role='ADMIN_CLASS' AND status='ACTIVE'` |
| 1 co-admin classe actif max | R-G04/R-G05 | index unique partiel `CO_ADMIN_CLASS` |
| 1 admin lycée actif max | R-G05 | index unique partiel `role_assignments(schoolId) WHERE role='ADMIN_SCHOOL'...` |
| 1 co-admin lycée actif max | R-G04 | index unique partiel `CO_ADMIN_SCHOOL` |
| 1 demande active par user/type/scope | R-G06 | index unique partiel `role_requests(userId, roleType, COALESCE(classId,''), COALESCE(schoolId,'')) WHERE status='PENDING'` |
| Mur global unique | R-M01 | index unique partiel `walls(type) WHERE type='GLOBAL'` |
| Mur école unique par lycée | R-M01 | index unique partiel `(type, schoolId) WHERE type='SCHOOL'` |
| Murs classe uniques par type | R-M01 | index unique partiel `(type, classId) WHERE type IN ('CLASS_PRIVATE','CLASS_PUBLIC')` |
| Consentement refusé définitif | R-C02 | trigger `enforce_consent_definitive()` sur `consents` |
| Consentement prof refusé définitif | R-C02/R-C04 | trigger `enforce_consent_definitive()` sur `teacher_consents` |
| 2 parrains minimum (activation) | US-E02 | **règle applicative** transactionnelle (compter `sponsorships APPROVED` avant passage `ACTIVE`) + contrôlable par trigger V2 |
| Délai anti-spam 7 jours | R-G06 | **règle applicative** (vérifier dernier `REJECTED` < 7j) + index sur `role_requests(userId, roleType, updatedAt)` |
| Expiration demande 30 jours | R-G06 | **règle applicative/cron** (job qui passe `PENDING` -> `EXPIRED` si `expiresAt < now()`) |

> Justification : les règles temporelles/compteurs (2 parrains, 7 jours, 30 jours) sont appliquées côté service dans une transaction Prisma/SQL pour garder des messages d'erreur métier clairs ; les invariants structurels sont en DB.

---

## 5. Index

### 5.1 Index Prisma (dans le schéma)

| Table | Index | Usage |
|---|---|---|
| `users` | `email`, `isDeleted` | login, filtrage RGPD |
| `schools` | `(city,name)`, `name` | recherche lycée (US-E01) |
| `classes` | `(schoolId,promoYear)`, `name` | recherche classe (US-E01) |
| `class_memberships` | `(userId,status)`, `(classId,status)` | "mes classes", file validation |
| `sponsorships` | `sponsorUserId`, `(targetMembershipId,status)` | parrainage, compteur |
| `consents` | `userId`, `(type,status)` | lecture profil, sélection reconstitution |
| `consent_history` | `(consentId,createdAt)`, `userId` | audit consentement |
| `teachers` | `(schoolId,lastName,firstName)` | annuaire profs |
| `role_requests` | `(userId,roleType,status)`, `(schoolId,status)`, `(classId,status)`, `(status,expiresAt)` | files d'attente, anti-abus, expiration |
| `role_assignments` | `(userId,role,status)`, `(schoolId,role,status)`, `(classId,role,status)` | contrôle d'accès |
| `walls` | `(type,state)` | résolution mur |
| `media` | `(classId,status,createdAt)`, `uploadedById`, `status`, `deletedAt` | fil du mur, modération |
| `media_wall_placements` | `(wallId,isVisible,publishedAt)` | affichage mur |
| `media_tag_suggestions` | `(mediaId,status)`, `(suggestedUserId,status)` | validation tags |
| `reconstructions` | `(classId,status,createdAt)` | historique reconstitutions |
| `reports` | `(status,createdAt)`, cibles | file modération |
| `audit_logs` | `(entityType,entityId,createdAt)`, `(actorId,createdAt)`, `(schoolId,createdAt)`, `(classId,createdAt)`, `(action,createdAt)` | audit RGPD/gouvernance |
| `notifications` | `(userId,readAt,createdAt)` | inbox utilisateur |

### 5.2 Index partiels / unicité métier (SQL)

Voir `prisma/rls.sql` : `uq_role_one_active_admin_per_class`, `uq_role_one_active_coadmin_per_class`, `uq_role_one_active_admin_per_school`, `uq_role_one_active_coadmin_per_school`, `uq_role_request_active_per_user_scope`, `uq_wall_global_single`, `uq_wall_school_per_school`, `uq_wall_class_per_type`.

---

## 6. RLS PostgreSQL natif (Neon)

> Fichier : `prisma/rls.sql`

### 6.1 Modèle d'exécution

L'application (Next.js / Prisma) pose le contexte utilisateur dans la transaction :

```sql
BEGIN;
SET LOCAL app.user_id = 'usr_...';
SET LOCAL app.is_platform_admin = 'false';
-- requêtes Prisma/SQL
COMMIT;
```

Helpers :

```sql
app_current_user_id()      -- text
app_is_platform_admin()    -- boolean
app_is_class_member(class_id text)  -- boolean (ACTIVE membership)
app_is_class_admin(class_id text)   -- boolean (ADMIN_CLASS/CO_ADMIN_CLASS ACTIVE)
app_is_school_admin(school_id text) -- boolean
app_is_school_member(school_id text)-- boolean
```

Les helpers sont `SECURITY DEFINER` + `SET search_path = public` pour éviter la récursion RLS et limiter la surface.

### 6.2 Matrice RLS (résumé)

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `users` | self ou admin général | service/migration | self ou admin | service/migration |
| `schools` | actifs (public) / admin | admin général | admin général ou admin lycée | admin général |
| `classes` | visibles (actif/membre/admin) | admin lycée/général | admin classe/lycée/général | admin |
| `class_memberships` | self, membres de classe, admins | self (demande) | self/admin classe/admin lycée | — |
| `sponsorships` | sponsor, cible, admin classe | membre ACTIVE de la même classe | sponsor/admin | — |
| `consents` | self, admin général | self | self (révocation) / admin | — |
| `consent_history` | self, admin | self/admin | — (immuable) | — |
| `teachers` | membres/admins du lycée | admin lycée | admin lycée | admin lycée |
| `teacher_consents` | membres/admins lycée | admin lycée | admin lycée | — |
| `family_consent_requests` | admins concernés | admin lycée | admin lycée | — |
| `role_requests` | demandeur, admins concernés | membre éligible (self) | décideur / annulation self | — |
| `role_assignments` | concernés/admins | admin niveau supérieur / co-admin par admin | décideur/self (accept/decline) | — |
| `walls` | selon type/visibilité/état | admin scope | admin scope | — |
| `media` | owner/admins/membres (privé) / public publié | membre actif classe | owner/admins | — |
| `media_wall_placements` | selon mur | admin mur/scope | admin mur/scope | admin |
| `media_tag_suggestions` | membre concerné/classe | admin/uploader | personne taggée/admin | — |
| `reconstructions` | membres si publiée / admins | admin classe | admin classe | — |
| `reports` | reporter/admins concernés | reporter | admins concernés | — |
| `moderation_actions` | admin/acteur | acteur admin | — | — |
| `audit_logs` | admin général/lycée/classe (scope) / acteur | acteur/admin | — (immuable) | — |
| `notifications` | self | admin/service | self (readAt) | — |
| `ethics_charter_versions` | active / admin | admin général | admin général | — |
| `charter_acceptances` | self/admin | self | — | — |

### 6.3 Notes de sécurité RLS

- **Service role / workers** (jobs IA, modération async, envoi email, cron expiration) : utiliser une connexion `BYPASSRLS` dédiée ou un rôle migration/service, jamais exposée au client.
- **NextAuth tables** : en pratique, les opérations Auth se font côté serveur. Les policies limitent l'accès au `userId` courant ; les flux signup/magic-link peuvent nécessiter un chemin service.
- **Lien public (`LINK_ONLY`)** : la validité du token de partage est vérifiée en couche applicative ; la RLS autorise la lecture du mur en `LINK_ONLY` mais l'API ne doit exposer le contenu qu'avec un token valide.
- **Défense en profondeur** : RLS DB + middleware Next.js + contrôles serveur (Zod/permissions) + rate limiting.

---

## 7. Migration Prisma

### 7.1 Fichier

`prisma/migrations/0001_init/migration.sql` (859 lignes, généré par `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`).

Contenu :
- 29 enums PostgreSQL
- 33 tables
- contraintes PK/UNIQUE/FK
- index standards Prisma

### 7.2 Ordre d'application (Neon)

```bash
# 1. Variables d'environnement
# DATABASE_URL=postgresql://...pooler.../neondb?sslmode=require
# DIRECT_URL=postgresql://...direct.../neondb?sslmode=require

# 2. Générer le client
npx prisma generate

# 3. Appliquer la migration
npx prisma migrate deploy

# 4. Appliquer contraintes métier + RLS
psql "$DIRECT_URL" -f prisma/rls.sql

# 5. Seed (dev/staging)
npx prisma db seed
```

### 7.3 Stratégie d'évolution

- Toute évolution de schéma passe par **Prisma migration**.
- Les politiques RLS et index partiels sont versionnés dans `prisma/rls.sql` (ou migrations SQL dédiées `0002_rls.sql` en V2).
- Ne pas modifier une migration appliquée ; créer une migration additive.

---

## 8. Seed de données de démonstration

> Fichier : `prisma/seed.ts`

Le seed crée un jeu cohérent pour démonstration MVP :

| Donnée | Valeur |
|---|---|
| Lycée | Lycée Victor Hugo, Paris (`lycee-victor-hugo-paris`) |
| Classe | Terminale S2, promo 2005 (`terminale-s2`) |
| Utilisateurs | 1 admin général, 1 admin lycée, 1 admin classe, 2 élèves actifs, 1 élève pending |
| Membres | 3 ACTIVE, 1 PENDING |
| Parrainages | 2 approbations (Julien), 1 approbation (Nouveau) |
| Rôles | `ADMIN_SCHOOL` (Paul Durand), `ADMIN_CLASS` (Sophie Bernard) |
| Consentements | Sophie: tout CONSENTED ; Julien: image/public OK, vidéo pending, school refusé ; Camille: tous REFUSED (cas R-C02) |
| Professeur | Mme Lefevre (Maths, principale), consentement CONSENTED |
| Murs | 4 murs créés (privé classe, public classe, lycée, global) |
| Média | 1 photo "Photo de classe - septembre 2004" (APPROVED, placée sur mur privé) |
| Reconstitution | 1 brouillon PHOTO avec 4 participants : 2 élèves inclus, 1 élève exclu (`REFUSED_IMAGE_RECONSTITUTION`), 1 prof inclus |
| Audit | 1 log `ROLE_CHANGE` |

Exécution :
```bash
npx prisma db seed
```

Configuration `package.json` (à ajouter) :
```json
{
  "prisma": { "seed": "tsx prisma/seed.ts" }
}
```

---

## 9. Règles métier couvertes (traçabilité)

| Règle | Couverture modèle |
|---|---|
| R-C01 4 consentements distincts | `ConsentType` (4 valeurs) + `consents` unique `(userId,type)` |
| R-C02 refus définitif | trigger `enforce_consent_definitive` + statut `REFUSED` |
| R-C03 révocable | `REVOKED` + `consent_history` + régénération via `reconstructions.parentReconstructionId` |
| R-C04 non-consentis exclus | `reconstruction_participants.included=false` + `exclusionReason` |
| R-C05 ayants droit | `family_consent_requests` + `teacher_consents` + preuve/signature |
| R-C06 mineurs floutés | `media.publicKey` (variante floutée) + règle applicative sur publication publique |
| R-G01..G08 gouvernance | `role_requests`, `role_assignments`, index uniques partiels, expiration/anti-spam |
| R-M01..M07 murs | `walls`, `wall_state_changes`, `media_wall_placements` |
| R-R01..R07 reconstitution | `reconstructions` + `reconstruction_participants` + versioning + validation |
| R-MOD01..03 modération | `reports`, `moderation_actions`, `audit_logs`, statuts média |
| US-E10 effacement | `users.isDeleted/deletedAt`, cascade/set-null, audit `RGPD_ERASURE` |

---

## 10. Points d'attention pour l'implémentation

1. **Transactions** : validation parrainage (2 approvals -> ACTIVE), décision rôle (request + assignment + audit), révocation consentement (consent + history + flag reconstitution) doivent être atomiques.
2. **RLS context** : wrapper Prisma `$transaction` qui exécute `SET LOCAL app.user_id = ...` en première requête.
3. **Service role** : workers (IA détection visages, génération reconstitution, emails, expiration cron) utilisent une connexion bypass RLS.
4. **Stockage R2** : DB ne stocke que les clés (`originalKey`, `publicKey`, `thumbnailKey`) ; suppression R2 lors de l'effacement RGPD.
5. **Données biométriques** : `face_detections.embeddingRef` est un pointeur optionnel ; éviter de stocker des embeddings bruts sans base légale/mesure sécurité dédiée. MVP : bbox + suggestion + validation humaine.
6. **Floutage public** : à la promotion vers mur public, générer une variante floutée si visages non-consentants détectés (`media.publicKey`).
7. **Reconstitution régénérée** : ne pas écraser la version publiée ; créer une nouvelle `reconstruction` avec `parentReconstructionId` (R-C03/R-R05).
8. **RGPD export** : prévoir endpoint d'export JSON (profil, consentements, médias, memberships, logs personnels).

---

## 11. Checklist de validation

- [x] Schéma Prisma complet (33 tables, 29 enums)
- [x] Relations et FK cohérentes
- [x] Contraintes d'intégrité (uniques, FK, checks métier SQL)
- [x] Index de recherche/performance
- [x] RLS PostgreSQL natif (Neon) avec helpers de session
- [x] Triggers d'intégrité consentement (refus définitif)
- [x] Migration SQL initiale générée
- [x] Seed de démonstration
- [x] Traçabilité vers Livrable A (US/règles/machines à états)

**Livrable B prêt pour revue.** Prochaine étape recommandée : Livrable C (architecture Next.js / routes / API / RBAC middleware / conventions R2 / jobs).