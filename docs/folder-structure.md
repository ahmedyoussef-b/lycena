# Folder Structure (cible MVP) — lycena

> Référence cible pour le Livrable C (squelette). À ajuster lors du bootstrap Next.js.

```text
lycena/
├── .env.example
├── .env.local                    # non versionné
├── .gitignore
├── README.md
├── ROADMAP.md
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── components.json               # Shadcn/UI config
├── prisma/
│   ├── schema.prisma
│   ├── rls.sql                   # RLS Neon + contraintes métier (post-migration)
│   ├── seed.ts
│   └── migrations/
│       └── 0001_init/migration.sql
├── public/
│   └── images/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── verify/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── search/page.tsx
│   │   │   ├── classes/[classId]/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── public/page.tsx
│   │   │   │   ├── consents/page.tsx
│   │   │   │   ├── reconstitution/page.tsx
│   │   │   │   └── admin/page.tsx
│   │   │   ├── schools/[schoolId]/
│   │   │   │   ├── page.tsx
│   │   │   │   └── admin/page.tsx
│   │   │   ├── global/page.tsx
│   │   │   ├── admin/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── role-requests/page.tsx
│   │   │   │   ├── moderation/page.tsx
│   │   │   │   └── rgpd/page.tsx
│   │   │   └── settings/
│   │   │       ├── profile/page.tsx
│   │   │       └── consents/page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── classes/[classId]/{members,media,consents,walls,reconstitutions}/route.ts
│   │       ├── media/{upload,[mediaId]}/route.ts
│   │       ├── role-requests/[requestId]/route.ts
│   │       ├── walls/[wallId]/{route,transitions}/route.ts
│   │       ├── reconstitutions/[reconstitutionId]/route.ts
│   │       ├── moderation/{reports,logs}/route.ts
│   │       └── rgpd/{export,erase}/route.ts
│   ├── components/
│   │   ├── ui/                   # Shadcn/UI
│   │   ├── layout/
│   │   ├── walls/
│   │   ├── media/
│   │   ├── consents/
│   │   ├── reconstitution/
│   │   ├── admin/
│   │   └── shared/
│   ├── lib/
│   │   ├── db.ts
│   │   ├── auth.ts
│   │   ├── r2.ts
│   │   ├── resend.ts
│   │   ├── rate-limit.ts
│   │   ├── permissions.ts
│   │   ├── rls.ts               # set LOCAL app.user_id / app.is_platform_admin
│   │   ├── state-machines/
│   │   └── utils.ts
│   ├── hooks/
│   ├── types/
│   └── middleware.ts
├── tests/
│   ├── e2e/
│   └── unit/
└── scripts/
```

**Notes**
- Les routes API sont indicatives ; le Livrable C fixera les contrats (DTO/validation Zod/RBAC).
- `lib/rls.ts` est requis pour poser le contexte RLS Neon dans les transactions Prisma.
- Les traitements IA/lourds (détection visages, génération reconstitution) doivent sortir du chemin Vercel CPU-intensif (worker/job).