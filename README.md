# REVIVRE (lycena)

Application web de reconstitution de classes de lycée — **uniquement avec les personnes consentantes**, sans deepfake.

## Stack (MVP)
- Next.js 14 (App Router) + TypeScript + Tailwind + Shadcn/UI
- Neon (PostgreSQL) + Prisma
- NextAuth v5 (Google/GitHub + magic link Resend)
- Cloudflare R2 (médias)
- Upstash Redis (rate limiting)
- ChromaDB (indexation vectorielle, option MVP)

## Démarrage local
1. Copier `.env.example` vers `.env.local` et renseigner les variables.
2. Installer les dépendances : `npm install`
3. Générer Prisma : `npm run prisma:generate`
4. Appliquer migrations : `npm run prisma:deploy` (ou `npm run prisma:migrate` en dev)
5. Appliquer RLS/contraintes : `psql "$DIRECT_URL" -f prisma/rls.sql`
6. Seed : `npm run prisma:seed`
7. Lancer : `npm run dev`

## Livrables
- `docs/livrable-b-modele-donnees.md` — modèle de données (Neon/Prisma/RLS)
- `ROADMAP.md` — roadmap Genesis → Birth
- `docs/folder-structure.md` — arborescence cible

## Principes non négociables
- Consentement granulaire, opt-in, révocable, tracé.
- Aucun deepfake (pas de synthèse vocale, pas de lip-sync).
- Les non-consentis sont exclus des reconstitutions.
- RLS PostgreSQL + contrôles serveur + audit logs.
