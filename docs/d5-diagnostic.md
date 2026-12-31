# D5 Diagnostic — npm install / certification

## Environnement (réel)
- OS: Windows (win32)
- Node: v22.23.2
- npm: 10.9.8
- Workspace: `E:\coveuse\projects\cmy9dfjhx0007o72x743m0iuf`
- Disque C: ~6.4 GB libres (248 GB utilisés)

## Tests réalisés

| # | Test | Résultat | Interprétation |
|---|---|---|---|
| 1 | `node -v && npm -v` | v22.23.2 / 10.9.8 | OK |
| 2 | `npm ping` | `PONG 392ms` | Réseau/registre npm OK |
| 3 | `npm config get fetch-timeout` | 300000 (5 min) | Timeout trop court pour install complet |
| 4 | `npm install` (complet) | ❌ TIMEOUT 300s (exit 143) | Install trop lourd pour fenêtre/conditions |
| 5 | `npm install --omit=dev --no-audit --no-fund --fetch-timeout=600000` | ✅ terminé (~2 min, warnings cleanup EBUSY) | Dépendances prod installables |
| 6 | `npm install -D typescript @types/node @types/react @types/react-dom prisma tsx vitest tailwindcss postcss autoprefixer ...` | ✅ ajouté 121 packages (42s) | Dev deps essentielles installables |
| 7 | `npm install @next/swc-win32-x64-msvc@14.2.18` | ✅ ajouté 1 package (1m) | Binaire SWC requis pour build Windows |

## Cause racine
1. **Timeout install complet trop court** (300s) pour l'ensemble des dépendances (prod + dev + playwright).
2. **Disque C faible** (~6.4 GB libres) augmente le risque d'échec/latence (node_modules + caches).
3. **SWC binaire natif** non résolu proprement lors de l'install partiel, nécessitant install explicite.
4. **Playwright/Chromium** (non installé) reste la dépendance la plus lourde pour E2E.

## Stratégie retenue (D5)
- **Option B (déblocage local partiel)** exécutée: install prod + dev essentials sans Playwright, puis validation locale.
- **Option C (CI GitHub Actions)** reste recommandée pour certification E2E complète (Playwright + Neon branch + secrets).

## Résultat
- Typecheck ✅
- Tests unitaires ✅ (4/4)
- Build Next.js ✅
- E2E ⚠️ non exécuté (Playwright non installé / pas d'infra DB)
