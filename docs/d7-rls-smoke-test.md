# D7 — Item 2: RLS Smoke Test (prod)

**Objectif** : prouver que les policies RLS isolent les données entre classes/utilisateurs.
**Prérequis** : item 1 complet (DB prod provisionnée, migrations + `prisma/rls.sql` appliqués).

## Contexte
- Le seed/migration tourne avec un rôle privilégié (owner/service). Ce test doit vérifier le comportement **applicatif**.
- L'app pose le contexte RLS via transaction :
  - `SET LOCAL app.user_id = '<user_id>'`
  - `SET LOCAL app.is_platform_admin = 'true'|'false'`

## Préparation (récupérer des IDs réels)
Exécuter en SQL (rôle admin/owner) :

```sql
-- Deux utilisateurs de classes différentes
SELECT cm."userId", cm."classId", c.name, c."promoYear"
FROM class_memberships cm
JOIN classes c ON c.id = cm."classId"
ORDER BY cm."classId"
LIMIT 10;

-- Un admin plateforme (si existe)
SELECT id, email, "isPlatformAdmin" FROM users WHERE "isPlatformAdmin" = true LIMIT 5;
```

Choisir :
- `USER_A` = membre actif classe A
- `CLASS_A` = classe de USER_A
- `USER_B` = membre actif classe B (différente)
- `CLASS_B` = classe de USER_B

## Tests

### T1 — Membre A lit sa propre classe (DOIT PASSER)
```sql
BEGIN;
SET LOCAL app.user_id = '<USER_A>';
SET LOCAL app.is_platform_admin = 'false';

SELECT id, "classId", status FROM class_memberships WHERE "classId" = '<CLASS_A>';
-- Attendu: >= 1 ligne

ROLLBACK;
```

### T2 — Membre A lit classe B (DOIT ÊTRE VIDE / BLOQUÉ)
```sql
BEGIN;
SET LOCAL app.user_id = '<USER_A>';
SET LOCAL app.is_platform_admin = 'false';

SELECT id, "classId", status FROM class_memberships WHERE "classId" = '<CLASS_B>';
-- Attendu: 0 ligne

ROLLBACK;
```

### T3 — Membre A lit médias classe B (DOIT ÊTRE VIDE / BLOQUÉ)
```sql
BEGIN;
SET LOCAL app.user_id = '<USER_A>';
SET LOCAL app.is_platform_admin = 'false';

SELECT id, "classId", "uploadedById" FROM media WHERE "classId" = '<CLASS_B>';
-- Attendu: 0 ligne

ROLLBACK;
```

### T4 — Membre A tente insert media dans classe B (DOIT ÉCHOUER)
```sql
BEGIN;
SET LOCAL app.user_id = '<USER_A>';
SET LOCAL app.is_platform_admin = 'false';

INSERT INTO media (id, "classId", "uploadedById", type, status, visibility, "originalKey", "mimeType", "sizeBytes", "createdAt", "updatedAt")
VALUES ('rls_test_media', '<CLASS_B>', '<USER_A>', 'PHOTO', 'UPLOADED', 'PRIVATE', 'test/key.jpg', 'image/jpeg', 123, now(), now());
-- Attendu: ERREUR RLS/permission denied

ROLLBACK;
```

### T5 — Membre A modifie membership classe B (DOIT ÉCHOUER / 0 row)
```sql
BEGIN;
SET LOCAL app.user_id = '<USER_A>';
SET LOCAL app.is_platform_admin = 'false';

UPDATE class_memberships SET status = 'ACTIVE' WHERE "classId" = '<CLASS_B>';
-- Attendu: 0 row affected OU erreur RLS

ROLLBACK;
```

### T6 — Admin plateforme lit classe B (DOIT PASSER si policy admin prévue)
```sql
BEGIN;
SET LOCAL app.user_id = '<ADMIN_USER_ID>';
SET LOCAL app.is_platform_admin = 'true';

SELECT id, "classId", status FROM class_memberships WHERE "classId" = '<CLASS_B>';
-- Attendu: lignes visibles (selon policy admin)

ROLLBACK;
```

### T7 — Sans contexte app (DOIT ÊTRE BLOQUÉ/VIDE)
```sql
BEGIN;
-- pas de SET LOCAL app.user_id
SELECT id FROM class_memberships LIMIT 10;
-- Attendu: 0 ligne ou erreur selon policy

ROLLBACK;
```

## Critères de réussite (item 2)
- [ ] T1 passe
- [ ] T2 retourne 0
- [ ] T3 retourne 0
- [ ] T4 échoue (RLS)
- [ ] T5 n'affecte aucune ligne classe B
- [ ] T6 conforme à la policy admin
- [ ] T7 bloqué/vide

## Rapport à produire
Copier les résultats dans `docs/d7-rls-smoke-test-report.md` :
- date/heure
- environnement (prod/staging)
- IDs utilisés (masqués si besoin)
- résultat par test (PASS/FAIL)
- capture/log SQL
