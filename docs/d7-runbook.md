# Runbook — REVIVRE (D7)

## Contacts
- Admin général: admin@lycena.app
- Support: support@lycena.app
- RGPD: rgpd@lycena.app
- Urgences: urgent@lycena.app

## Incidents

### DB down (Neon)
- Vérifier Neon dashboard / status.
- Vérifier `DATABASE_URL`/`DIRECT_URL` Vercel.
- Si migration manquante: `npx prisma migrate deploy`.
- Escalade si > 15 min.

### Upload R2 échoue
- Vérifier bucket, clés R2, quota.
- Vérifier logs Sentry/Vercel sur routes `/api/media/*`.
- Fallback temporaire: suspendre upload (communication).

### Emails Resend échouent
- Vérifier domaine SPF/DKIM/DMARC et quota.
- Fallback: notifications in-app seulement.

### Cron daily échoue
- Vérifier logs Vercel `/api/cron/daily`.
- Relancer manuellement:
  `curl -H "Authorization: Bearer $CRON_SECRET" https://lycena.app/api/cron/daily`
- Investiguer job spécifique (expire-role-requests / expire-family-consents / cleanup-media).

### Contenu illicite / signalement
- Admin classe: hide/delete via modération.
- Admin lycée/général: escalade.
- Tracer dans moderation/report logs.

### Demande RGPD (effacement)
- Traiter via procédure admin.
- Supprimer/anonymiser données compte.
- Délai cible: < 30 jours.
- Confirmer par email.

### Signalement “deepfake”
- Rappel design: pas de voix synthétique, pas de lip-sync, pas de visage généré ex nihilo.
- Vérifier la reconstitution/média concerné.
- Désactiver/retrait préventif si doute.

## Escalade
1. Admin classe (immédiat)
2. Admin lycée (< 4h)
3. Admin général (< 24h)
4. Fondateur / urgence (immédiat)

## Post-mortem (incident majeur)
- Créer `docs/incidents/YYYY-MM-DD.md`
- Cause racine, impact, correctif, prévention.
