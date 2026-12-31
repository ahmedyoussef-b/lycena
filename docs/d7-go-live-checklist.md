# Go-Live Checklist — REVIVRE (D7)

> **GARDE-FOU BLOQUANT** : le go-live est interdit tant que D6 n'est pas certifié vert.

## 🔒 Certification D6 (BLOQUANT)
- [ ] Run CI `CI — Certify MVP` vert sur GitHub Actions
- [ ] URL du run CI archivée dans `docs/mvp-validation-report.md`
- [ ] `docs/mvp-validation-report.md` statut = ✅ CERTIFIÉ
- [ ] 10/10 CA verts (CA-D01 → CA-D10)

## 🏗️ Infrastructure (BLOQUANT)
- [ ] Neon branche `main` (prod) créée + migrations appliquées
- [ ] Neon branche `test` (E2E) créée
- [ ] Neon branche `preview` créée
- [ ] RLS appliquée sur prod (`prisma/rls.sql`)
- [ ] R2 bucket `lycena-media-prod` créé
- [ ] Resend domaine `lycena.app` vérifié (SPF/DKIM/DMARC)
- [ ] Upstash base `lycena-prod` créée
- [ ] Sentry projet créé
- [ ] Better Stack/UptimeRobot moniteur créé
- [ ] Vercel projet + domaine `lycena.app` configuré

## ⚙️ Configuration Vercel (BLOQUANT)
- [ ] Variables d'env prod/preview configurées
- [ ] `ENABLE_TEST_AUTH=false` en production
- [ ] `NEXTAUTH_URL=https://lycena.app`
- [ ] `CRON_SECRET` configuré
- [ ] Cron daily actif (`/api/cron/daily`)

## 🌱 Seed pilote (BLOQUANT)
- [ ] `npm run prisma:seed:pilot` exécuté sur DB prod
- [ ] 2 promos seedées (Victor Hugo Paris 2005 TS2, Lycée Pilote Tunis 1995 TC)
- [ ] Ambassadeurs recrutés (2-3 par promo)
- [ ] 10-15 membres pilotes par promo

## 📊 Monitoring (BLOQUANT)
- [ ] Sentry reçoit des événements (test)
- [ ] Vercel Analytics actif
- [ ] Uptime monitor actif
- [ ] Alertes email configurées

## 📣 Communication (BLOQUANT)
- [ ] Landing `/` publiée
- [ ] FAQ `/faq` publiée
- [ ] Contact `/contact` publiée
- [ ] Plan de lancement validé
- [ ] Messages ambassadeurs/prése prêts

## 🧪 Smoke test manuel prod (BLOQUANT)
- [ ] Login Google
- [ ] Login GitHub
- [ ] Recherche classe pilote
- [ ] Demande adhésion + 2 parrainages
- [ ] Upload média
- [ ] Consentements 4 types
- [ ] Reconstitution (mock) / promotion + floutage
- [ ] Cron daily manuel avec `Authorization: Bearer $CRON_SECRET`

## ✅ Décision
- [ ] `npm run pre-go-live-check` = GO-LIVE AUTORISÉ
- [ ] Date go-live décidée
- [ ] Annonce publiée
- [ ] Monitoring renforcé 48h
