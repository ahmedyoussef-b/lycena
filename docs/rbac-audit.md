# RBAC Audit — REVIVRE (D3.2)

| Route | Méthode | RBAC | Statut |
|---|---|---|---|
| `/api/memberships` | POST | Auth + self (service) | ✅ |
| `/api/sponsorships` | POST | Auth + membre actif classe (service) | ✅ |
| `/api/consents` | GET/POST | Auth + self (userId session) | ✅ |
| `/api/media/upload` | POST | Auth + `requireActiveClassMember` | ✅ |
| `/api/media/[id]/finalize` | POST | Auth + uploader (service) | ✅ |
| `/api/media/[id]/tags` | GET | Auth + `requireActiveClassMember` | ✅ |
| `/api/media/[id]/tags/[tagId]` | POST | Auth + session (à durcir: membre classe/tag owner) | ⚠️ partiel |
| `/api/media/[id]/report` | POST | Auth + `requireActiveClassMember` | ✅ |
| `/api/media/[id]/promote` | POST | Auth + `requireClassAdmin` | ✅ |
| `/api/media/promotions` | GET | Auth + `requireClassAdmin` / platform admin | ✅ |
| `/api/media/promotions/[id]` | PATCH | Auth + `requireClassAdmin` | ✅ |
| `/api/moderation/queue` | GET | Auth + `requireClassAdmin` / platform admin | ✅ |
| `/api/moderation/[mediaId]` | PATCH | Auth + `requireClassAdmin` | ✅ |
| `/api/role-requests` | GET/POST | Auth + self + anti-abus | ✅ |
| `/api/role-requests/[id]/approve` | POST | Auth + `requireSchoolAdmin` ou `requirePlatformAdmin` selon scope | ✅ |
| `/api/role-requests/[id]/reject` | POST | Auth + `requireSchoolAdmin` ou `requirePlatformAdmin` selon scope | ✅ |
| `/api/role-requests/[id]/cancel` | POST | Auth + requester=self | ✅ |
| `/api/co-admin` | POST | Auth (à durcir: admin scope) | ⚠️ partiel |
| `/api/co-admin/[id]` | PATCH | Auth + admin scope / platform | ✅ |
| `/api/notifications` | GET | Auth + userId session | ✅ |
| `/api/notifications/[id]/read` | PATCH | Auth + owner check | ✅ |
| `/api/family-consent` | POST | Auth + `requireSchoolAdmin` | ✅ |
| `/api/family-consent/[token]` | GET/POST | Public token hashé + expiration | ✅ (par design) |
| `/api/cron/[job]` | GET | `CRON_SECRET` Bearer | ✅ |
| `/api/classes/[classId]/members` | GET | Auth + `requireClassAdmin` | ✅ |

Légende: ✅ câblé / ⚠️ partiel (à durcir) / ❌ absent.
