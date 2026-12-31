# Monitoring — REVIVRE (D7)

## Outils
- Vercel Analytics (trafic/web vitals)
- Sentry (erreurs client/serveur) — à installer/configurer lors du provisionnement prod
- Better Stack / UptimeRobot (uptime)
- Neon monitoring (DB)
- Resend dashboard (emails)

## Alertes minimales
| Alerte | Seuil | Canal |
|---|---|---|
| 5xx / erreurs app | pic anormal | Sentry email |
| Uptime down | 2 échecs | Uptime email/SMS |
| Cron daily échoue | 1 échec | Vercel/Sentry email |
| DB connexions/usage | > 80% | Neon email |
| Quota Resend | > 80% | Resend email |

## Vérifications post-déploiement
- Déclencher une erreur test Sentry (preview) puis vérifier réception.
- Vérifier dashboard Vercel Analytics après trafic réel.
- Vérifier exécution `/api/cron/daily` (manuel + cron planifié).
- Vérifier logs Vercel sur routes sensibles (auth, upload, promote, role-requests).
