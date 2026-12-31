# Checklist RGPD — REVIVRE (MVP)

## Consentements (R-C01..C06)
- [ ] 4 consentements distincts (image reconstitution, vidéo, mur public, mur lycée)
- [ ] Opt-in explicite (pas de pré-cochage)
- [ ] Révocabilité à tout moment
- [ ] Refus définitif (pas de réintégration automatique)
- [ ] Trace: date, IP, user-agent, version, historique (`consent_history`)
- [ ] Consentement ayants droit (lien sécurisé, preuve, décision tracée)

## Droits des personnes
- [ ] Droit d'accès / export (endpoint RGPD export JSON) — TODO D3 final
- [ ] Droit à l'effacement (suppression/anonymisation compte + retrait futures reconstitutions) — TODO
- [ ] Droit d'opposition (refus définitif)
- [ ] Droit de rectification (profil)

## Données & sécurité
- [ ] Minimisation des données (pas de biométrie brute stockée en DB MVP)
- [ ] RLS PostgreSQL activé (Neon) + policies
- [ ] Secrets en env (Vercel), jamais en code
- [ ] TLS en transit, chiffrement au repos (Neon/R2)
- [ ] Logs d'audit actions sensibles
- [ ] Rate limiting (Upstash)

## Rétention
- [ ] Médias supprimés: purge 30 jours (cron `cleanup-media`)
- [ ] Logs modération: 12 mois (politique à appliquer)
- [ ] Demandes expirées: 30 jours (cron)

## Sous-traitants / hébergement
- [ ] Neon EU (DB)
- [ ] Cloudflare R2 (médias)
- [ ] Vercel (hébergement)
- [ ] Resend (emails)
- [ ] Upstash (rate limit) — vérifier localisation/clauses
- [ ] Registre des traitements documenté

## Produit / UX
- [ ] Charte éthique affichée et versionnée
- [ ] Information claire sur l'usage des images
- [ ] Aucun deepfake / aucune synthèse vocale
- [ ] Mineurs: floutage par défaut sur murs publics
