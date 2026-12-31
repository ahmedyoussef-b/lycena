# PROJECT INITIATION REQUEST

## 1. CORE CONCEPT
- **Project Name:** lycena
- **Description:** # 📘 LIVRABLE A — Cahier des charges fonctionnel complet

**Projet** : Application web de reconstitution de classes de lycée (nom de code : **REVIVRE**)
**Version** : 1.0 — MVP
**Pile technique** : Next.js (App Router) + Neon (PostgreSQL) + Prisma + NextAuth + Cloudflare R2 + Vercel + Polling
**Public cible de ce document** : IA de développement interne, équipe produit, décideurs humains

---

## 1. Vision produit

> **REVIVRE** permet aux anciens élèves d'un lycée de se retrouver autour de murs collaboratifs (photos, vidéos, souvenirs), puis de générer une **reconstitution vidéo courte de leur classe** — **uniquement avec les personnes consentantes** — sans jamais recourir au deepfake.

**Promesse** : *"Retrouve ta classe. Revois ton prof. Sans jamais trahir personne."*

**Anti-promesse** : pas de deepfake, pas de personne non consentante, pas de contenu volé.

---

## 2. Personas

| Persona | Description | Objectifs | Contraintes |
|---|---|---|---|
| **Élève** (membre) | Ancien élève inscrit dans une classe | Retrouver ses camarades, partager des souvenirs, voir la reconstitution | Consentement granulaire, vie privée |
| **Admin classe** | Membre élu/validé qui gère sa classe | Valider les inscriptions, modérer, lancer les reconstitutions, configurer les murs | Restreint à sa classe, supervisé par admin lycée |
| **Admin lycée** | Référent du lycée | Valider les classes, modérer les murs lycée, gérer les professeurs, valider les admins classe | Supervisé par admin général |
| **Admin général** | Administrateur plateforme | Modération globale, charte, RGPD, nomination admin lycée | Responsabilité juridique |
| **Famille / ayant droit** | Proche d'un élève ou professeur décédé | Donner ou refuser le consentement pour l'inclusion dans une reconstitution | Vérification d'identité, consentement écrit |
| **Visiteur** | Non inscrit, curieux | Découvrir le concept, demander à rejoindre une classe | Accès limité au mur public global |

---

## 3. User stories par rôle

### 3.1 Élève (membre)

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-E01 | En tant qu'ancien élève, je veux **rechercher mon lycée et ma classe** (ville + lycée + année + nom de classe) pour m'inscrire | Must | Recherche par ville → lycée → année → classe ; résultats affichés avec nombre de membres |
| US-E02 | En tant qu'ancien élève, je veux **m'inscrire dans ma classe** avec vérification par parrainage (2 membres validés) pour éviter les usurpations | Must | Statut `PENDING` → 2 parrains valident → `ACTIVE` ; notification à chaque étape |
| US-E03 | En tant que membre, je veux **gérer mes consentements** (image, vidéo, mur public, reconstitution) séparément pour contrôler ce qui est partagé | Must | 4 cases opt-in distinctes, révocables à tout moment, tracées |
| US-E04 | En tant que membre, je veux **uploader des photos et vidéos** sur le mur privé de ma classe | Must | Upload R2, compression, détection visages automatique, modération |
| US-E05 | En tant que membre, je veux **voir les suggestions de tags** proposées par l'IA et les valider ou les rejeter | Must | Suggestions avec score de confiance, validation humaine obligatoire, pas d'identification automatique |
| US-E06 | En tant que membre, je veux **voter pour le(s) professeur(s)** à inclure dans la reconstitution | Should | Choix multiple, liste des professeurs de la classe avec statut de consentement |
| US-E07 | En tant que membre, je veux **voir la reconstitution** de ma classe et la partager si le mur public est activé | Must | Reconstitution validée par admin classe, téléchargeable, partageable |
| US-E08 | En tant que membre, je veux **signaler un contenu** problématique | Must | Bouton signalement, notification admin classe, log de modération |
| US-E09 | En tant que membre, je veux **demander à devenir admin classe** | Should | Formulaire de demande avec motif, validation par admin lycée |
| US-E10 | En tant que membre, je veux **exercer mon droit à l'effacement** (supprimer mon compte et mes données) | Must | Suppression compte → retrait des reconstitutions futures, régénération des passées sans la personne |

### 3.2 Admin classe

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-AC01 | En tant qu'admin classe, je veux **valider ou rejeter les inscriptions** de ma classe | Must | File d'attente, motif obligatoire en cas de rejet, notification |
| US-AC02 | En tant qu'admin classe, je veux **nommer un co-admin** | Should | Nomination directe, révocable, tracée, notification au co-admin |
| US-AC03 | En tant qu'admin classe, je veux **configurer l'état des murs de ma classe** (privé, public, visibilité) | Must | 4 états (`ACTIVE`, `READ_ONLY`, `DISABLED`, `ARCHIVED`), visibilité (`LYCEE_ONLY`, `SITE_PUBLIC`, `LINK_ONLY`), transitions tracées |
| US-AC04 | En tant qu'admin classe, je veux **promouvoir ou rétrograder un média** entre privé et public | Must | Floutage automatique des non-consentants sur le public, vali
- **Target Users:** Utilisateurs finaux de l'application

## 2. MISSION FOR ARCHITECT (DEEPSEEK)
You are the Lead Architect. Your task is to:
1. Define the detailed Database Schema (Prisma) for this specific app.
2. Create a Phase-by-Phase Roadmap (Genesis to Birth) in Markdown format.
3. Define the initial Folder Structure.

## 3. VALIDATED TECH STACK (STRICT CONSTRAINT)
You MUST use ONLY the following technologies. Do not suggest alternatives.
- Frontend: Next.js 14 (App Router)
- Styling: Tailwind CSS, Shadcn/UI
- Database: Neon (PostgreSQL), Prisma ORM
- AI/Vector: ChromaDB (Vectoriel)
- Format de sortie: Markdown structure avec blocs de code explicites

## 4. OUTPUT FORMAT
Provide ONLY the structured ROADMAP.md content and the initial schema.prisma code.

## 5. PROTOCOL REMINDER
- Use TOKEN SAVER format for future steps.
- Wait for Technical Validation from OpenCode before execution.

**GO.**