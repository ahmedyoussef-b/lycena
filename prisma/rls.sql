-- ============================================================
-- REVIVRE / LIVRABLE B
-- RLS PostgreSQL (Neon) + contraintes complÃ©mentaires
-- Ã€ appliquer aprÃ¨s la migration Prisma (0001_init).
-- ============================================================
-- Principe :
--   - L'application ouvre une transaction et pose les variables de session :
--       SET LOCAL app.user_id = '<cuid>';
--       SET LOCAL app.is_platform_admin = 'true'|'false';
--   - Les politiques RLS s'appuient sur ces variables.
--   - Le rÃ´le applicatif (app_role) est utilisÃ© par Next.js/Prisma.
--   - Un rÃ´le de migration (migration_role) bypass RLS pour les migrations/admin.
-- ============================================================

-- ---------- RÃ´les (Ã  adapter aux noms rÃ©els Neon) ----------
-- ---------- Rôles (Neon / prod) ----------
-- app_role: rôle applicatif non-owner, NOBYPASSRLS. Les transactions app font SET LOCAL ROLE app_role.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_role') THEN
    CREATE ROLE app_role NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_role;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO app_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO app_role;

-- Permet au rôle de connexion courant (owner/login Neon) d'assumer app_role dans la transaction.
GRANT app_role TO CURRENT_USER;
-- ---------- Helpers ----------
CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '');
$$;

CREATE OR REPLACE FUNCTION app_is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('app.is_platform_admin', true), 'false') = 'true';
$$;

CREATE OR REPLACE FUNCTION app_is_class_member(p_class_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1 FROM class_memberships cm
    WHERE cm."classId" = p_class_id
      AND cm."userId" = app_current_user_id()
      AND cm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION app_is_class_admin(p_class_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1 FROM role_assignments ra
    WHERE ra."classId" = p_class_id
      AND ra."userId" = app_current_user_id()
      AND ra.role IN ('ADMIN_CLASS', 'CO_ADMIN_CLASS')
      AND ra.status = 'ACTIVE'
  );
$$;

-- Targeted helper for report flow (avoids RLS WITH CHECK edge-case on media UPDATE under FORCE RLS + app_role)
CREATE OR REPLACE FUNCTION app_flag_media_for_report(p_media_id text, p_class_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
DECLARE
  v_updated int;
BEGIN
  IF NOT (app_is_class_member(p_class_id) OR app_is_class_admin(p_class_id) OR app_is_platform_admin()) THEN
    RAISE EXCEPTION 'not_allowed_to_report_media' USING ERRCODE = '42501';
  END IF;

  UPDATE media
  SET status = 'FLAGGED', "updatedAt" = NOW()
  WHERE id = p_media_id AND "classId" = p_class_id;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

CREATE OR REPLACE FUNCTION app_is_school_admin(p_school_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1 FROM role_assignments ra
    WHERE ra."schoolId" = p_school_id
      AND ra."userId" = app_current_user_id()
      AND ra.role IN ('ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL')
      AND ra.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION app_is_school_member(p_school_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM class_memberships cm
    JOIN classes c ON c.id = cm."classId"
    WHERE c."schoolId" = p_school_id
      AND cm."userId" = app_current_user_id()
      AND cm.status = 'ACTIVE'
  );
$$;

-- ============================================================
-- CONTRAINTES COMPLÃ‰MENTAIRES (intÃ©gritÃ© mÃ©tier)
-- ============================================================

-- 1 admin actif max par classe
CREATE UNIQUE INDEX IF NOT EXISTS uq_role_one_active_admin_per_class
  ON role_assignments ("classId")
  WHERE role = 'ADMIN_CLASS' AND status = 'ACTIVE' AND "classId" IS NOT NULL;

-- 1 co-admin actif max par classe
CREATE UNIQUE INDEX IF NOT EXISTS uq_role_one_active_coadmin_per_class
  ON role_assignments ("classId")
  WHERE role = 'CO_ADMIN_CLASS' AND status = 'ACTIVE' AND "classId" IS NOT NULL;

-- 1 admin actif max par lycÃ©e
CREATE UNIQUE INDEX IF NOT EXISTS uq_role_one_active_admin_per_school
  ON role_assignments ("schoolId")
  WHERE role = 'ADMIN_SCHOOL' AND status = 'ACTIVE' AND "schoolId" IS NOT NULL;

-- 1 co-admin actif max par lycÃ©e
CREATE UNIQUE INDEX IF NOT EXISTS uq_role_one_active_coadmin_per_school
  ON role_assignments ("schoolId")
  WHERE role = 'CO_ADMIN_SCHOOL' AND status = 'ACTIVE' AND "schoolId" IS NOT NULL;

-- 1 seule demande active par utilisateur/type/scope (anti-abus R-G06)
CREATE UNIQUE INDEX IF NOT EXISTS uq_role_request_active_per_user_scope
  ON role_requests ("userId", "roleType", COALESCE("classId", ''), COALESCE("schoolId", ''))
  WHERE status = 'PENDING';

-- UnicitÃ© mur GLOBAL (pas de classId/schoolId)
CREATE UNIQUE INDEX IF NOT EXISTS uq_wall_global_single
  ON walls (type)
  WHERE type = 'GLOBAL';

-- UnicitÃ© mur SCHOOL par lycÃ©e
CREATE UNIQUE INDEX IF NOT EXISTS uq_wall_school_per_school
  ON walls (type, "schoolId")
  WHERE type = 'SCHOOL' AND "schoolId" IS NOT NULL;

-- UnicitÃ© mur classe par classe (private/public)
CREATE UNIQUE INDEX IF NOT EXISTS uq_wall_class_per_type
  ON walls (type, "classId")
  WHERE type IN ('CLASS_PRIVATE', 'CLASS_PUBLIC') AND "classId" IS NOT NULL;

-- Consentement : empÃªcher le retour automatique de REFUSED/DECEASED_NO_CONSENT vers CONSENTED via trigger
CREATE OR REPLACE FUNCTION enforce_consent_definitive()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status = 'REFUSED' AND NEW.status NOT IN ('REFUSED') THEN
    RAISE EXCEPTION 'Consent REFUSED is definitive (R-C02). Create a new explicit process if legally required.';
  END IF;
  IF OLD.status = 'DECEASED_NO_CONSENT' AND NEW.status <> 'DECEASED_NO_CONSENT' THEN
    RAISE EXCEPTION 'Consent DECEASED_NO_CONSENT is definitive (R-C04).';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_consent_definitive ON consents;
CREATE TRIGGER trg_consent_definitive
BEFORE UPDATE OF status ON consents
FOR EACH ROW EXECUTE FUNCTION enforce_consent_definitive();

-- Teacher consent : mÃªme rÃ¨gle
DROP TRIGGER IF EXISTS trg_teacher_consent_definitive ON teacher_consents;
CREATE TRIGGER trg_teacher_consent_definitive
BEFORE UPDATE OF status ON teacher_consents
FOR EACH ROW EXECUTE FUNCTION enforce_consent_definitive();

-- Audit auto : horodatage update (safety net)
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW."updatedAt" = now(); RETURN NEW; END; $$;

-- (Prisma gÃ¨re @updatedAt, trigger optionnel en dÃ©fense en profondeur)

-- ============================================================
-- ACTIVATION RLS
-- ============================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsorships ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_consent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE walls ENABLE ROW LEVEL SECURITY;
ALTER TABLE wall_state_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_wall_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE face_detections ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_tag_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconstructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconstruction_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE ethics_charter_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE charter_acceptances ENABLE ROW LEVEL SECURITY;

-- Forcer RLS mÃªme pour le owner de table (sauf rÃ´les BYPASSRLS)
ALTER TABLE users FORCE ROW LEVEL SECURITY;
ALTER TABLE consents FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE family_consent_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE accounts FORCE ROW LEVEL SECURITY;
ALTER TABLE sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE verification_tokens FORCE ROW LEVEL SECURITY;
ALTER TABLE schools FORCE ROW LEVEL SECURITY;
ALTER TABLE classes FORCE ROW LEVEL SECURITY;
ALTER TABLE class_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE sponsorships FORCE ROW LEVEL SECURITY;
ALTER TABLE consent_history FORCE ROW LEVEL SECURITY;
ALTER TABLE teachers FORCE ROW LEVEL SECURITY;
ALTER TABLE class_teachers FORCE ROW LEVEL SECURITY;
ALTER TABLE teacher_consents FORCE ROW LEVEL SECURITY;
ALTER TABLE role_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE role_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE walls FORCE ROW LEVEL SECURITY;
ALTER TABLE wall_state_changes FORCE ROW LEVEL SECURITY;
ALTER TABLE media FORCE ROW LEVEL SECURITY;
ALTER TABLE media_wall_placements FORCE ROW LEVEL SECURITY;
ALTER TABLE face_detections FORCE ROW LEVEL SECURITY;
ALTER TABLE media_tag_suggestions FORCE ROW LEVEL SECURITY;
ALTER TABLE media_tags FORCE ROW LEVEL SECURITY;
ALTER TABLE comments FORCE ROW LEVEL SECURITY;
ALTER TABLE reconstructions FORCE ROW LEVEL SECURITY;
ALTER TABLE reconstruction_participants FORCE ROW LEVEL SECURITY;
ALTER TABLE teacher_votes FORCE ROW LEVEL SECURITY;
ALTER TABLE reports FORCE ROW LEVEL SECURITY;
ALTER TABLE moderation_actions FORCE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE ethics_charter_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE charter_acceptances FORCE ROW LEVEL SECURITY;
ALTER TABLE vector_documents FORCE ROW LEVEL SECURITY;
ALTER TABLE media_promotions FORCE ROW LEVEL SECURITY;

-- ============================================================
-- POLICIES
-- ============================================================

-- ---------- users ----------
DROP POLICY IF EXISTS users_select_self_or_admin ON users;
CREATE POLICY users_select_self_or_admin ON users
FOR SELECT USING (
  id = app_current_user_id() OR app_is_platform_admin()
);
DROP POLICY IF EXISTS users_update_self ON users;
CREATE POLICY users_update_self ON users
FOR UPDATE USING (id = app_current_user_id() OR app_is_platform_admin())
WITH CHECK (id = app_current_user_id() OR app_is_platform_admin());
-- Insert/delete gÃ©rÃ©s par service auth/migration (bypass) ou admin.

-- ---------- accounts / sessions / verification_tokens ----------
-- Ces tables sont gÃ©rÃ©es par NextAuth via le rÃ´le applicatif.
-- On restreint Ã  l'utilisateur courant ; le flux auth server-side utilise une transaction avec app.user_id.
DROP POLICY IF EXISTS accounts_self ON accounts;
CREATE POLICY accounts_self ON accounts
FOR ALL USING ("userId" = app_current_user_id() OR app_is_platform_admin())
WITH CHECK ("userId" = app_current_user_id() OR app_is_platform_admin());

DROP POLICY IF EXISTS sessions_self ON sessions;
CREATE POLICY sessions_self ON sessions
FOR ALL USING ("userId" = app_current_user_id() OR app_is_platform_admin())
WITH CHECK ("userId" = app_current_user_id() OR app_is_platform_admin());

-- verification_tokens : pas d'accÃ¨s direct client ; accÃ¨s via service role/migration uniquement.
DROP POLICY IF EXISTS verification_tokens_admin_only ON verification_tokens;
CREATE POLICY verification_tokens_admin_only ON verification_tokens
FOR ALL USING (app_is_platform_admin())
WITH CHECK (app_is_platform_admin());

-- ---------- schools ----------
DROP POLICY IF EXISTS schools_select_public ON schools;
CREATE POLICY schools_select_public ON schools
FOR SELECT USING ("isActive" = true OR app_is_platform_admin());
DROP POLICY IF EXISTS schools_insert_admin ON schools;
CREATE POLICY schools_insert_admin ON schools
FOR INSERT WITH CHECK (app_is_platform_admin());
DROP POLICY IF EXISTS schools_update_admin ON schools;
CREATE POLICY schools_update_admin ON schools
FOR UPDATE USING (app_is_platform_admin() OR app_is_school_admin(id))
WITH CHECK (app_is_platform_admin() OR app_is_school_admin(id));

-- ---------- classes ----------
DROP POLICY IF EXISTS classes_select_visible ON classes;
CREATE POLICY classes_select_visible ON classes
FOR SELECT USING (
  status = 'ACTIVE'
  OR app_is_platform_admin()
  OR app_is_school_admin("schoolId")
  OR app_is_class_member(id)
);
DROP POLICY IF EXISTS classes_insert_school_admin ON classes;
CREATE POLICY classes_insert_school_admin ON classes
FOR INSERT WITH CHECK (app_is_platform_admin() OR app_is_school_admin("schoolId"));
DROP POLICY IF EXISTS classes_update_admin ON classes;
CREATE POLICY classes_update_admin ON classes
FOR UPDATE USING (
  app_is_platform_admin() OR app_is_school_admin("schoolId") OR app_is_class_admin(id)
)
WITH CHECK (
  app_is_platform_admin() OR app_is_school_admin("schoolId") OR app_is_class_admin(id)
);

-- ---------- class_memberships ----------
DROP POLICY IF EXISTS memberships_select ON class_memberships;
CREATE POLICY memberships_select ON class_memberships
FOR SELECT USING (
  "userId" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR app_is_class_member("classId") -- active members can read memberships in their class (needed for sponsorship/list)
);
DROP POLICY IF EXISTS memberships_insert_self ON class_memberships;
CREATE POLICY memberships_insert_self ON class_memberships
FOR INSERT WITH CHECK ("userId" = app_current_user_id());
DROP POLICY IF EXISTS memberships_update ON class_memberships;
CREATE POLICY memberships_update ON class_memberships
FOR UPDATE USING (
  "userId" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR app_is_class_member("classId") -- needed for sponsorship status transitions (service-enforced)
)
WITH CHECK (
  "userId" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR app_is_class_member("classId")
);

-- ---------- sponsorships ----------
DROP POLICY IF EXISTS sponsorships_select ON sponsorships;
CREATE POLICY sponsorships_select ON sponsorships
FOR SELECT USING (
  "sponsorUserId" = app_current_user_id()
  OR EXISTS (
    SELECT 1 FROM class_memberships cm
    WHERE cm.id = "targetMembershipId"
      AND (cm."userId" = app_current_user_id() OR app_is_class_admin(cm."classId"))
  )
  OR EXISTS (
    SELECT 1 FROM class_memberships target
    JOIN class_memberships me ON me."classId" = target."classId"
    WHERE target.id = "targetMembershipId"
      AND me."userId" = app_current_user_id()
      AND me.status = 'ACTIVE'
  )
  OR app_is_platform_admin()
);
DROP POLICY IF EXISTS sponsorships_insert_active_member ON sponsorships;
CREATE POLICY sponsorships_insert_active_member ON sponsorships
FOR INSERT WITH CHECK (
  "sponsorUserId" = app_current_user_id()
  AND EXISTS (
    SELECT 1 FROM class_memberships target
    JOIN class_memberships sponsor ON sponsor."classId" = target."classId"
    WHERE target.id = "targetMembershipId"
      AND sponsor."userId" = app_current_user_id()
      AND sponsor.status = 'ACTIVE'
      AND target.status = 'PENDING'
  )
);
DROP POLICY IF EXISTS sponsorships_update_sponsor ON sponsorships;
CREATE POLICY sponsorships_update_sponsor ON sponsorships
FOR UPDATE USING ("sponsorUserId" = app_current_user_id() OR app_is_platform_admin())
WITH CHECK ("sponsorUserId" = app_current_user_id() OR app_is_platform_admin());

-- ---------- consents ----------
DROP POLICY IF EXISTS consents_select_own_or_admin ON consents;
CREATE POLICY consents_select_own_or_admin ON consents
FOR SELECT USING (
  "userId" = app_current_user_id()
  OR app_is_platform_admin()
);
DROP POLICY IF EXISTS consents_insert_own ON consents;
CREATE POLICY consents_insert_own ON consents
FOR INSERT WITH CHECK ("userId" = app_current_user_id());
DROP POLICY IF EXISTS consents_update_own ON consents;
CREATE POLICY consents_update_own ON consents
FOR UPDATE USING ("userId" = app_current_user_id() OR app_is_platform_admin())
WITH CHECK ("userId" = app_current_user_id() OR app_is_platform_admin());

DROP POLICY IF EXISTS consent_history_select_own_or_admin ON consent_history;
CREATE POLICY consent_history_select_own_or_admin ON consent_history
FOR SELECT USING ("userId" = app_current_user_id() OR app_is_platform_admin());
DROP POLICY IF EXISTS consent_history_insert_own_or_admin ON consent_history;
CREATE POLICY consent_history_insert_own_or_admin ON consent_history
FOR INSERT WITH CHECK ("userId" = app_current_user_id() OR "actorId" = app_current_user_id() OR app_is_platform_admin());

-- ---------- teachers / teacher_consents / class_teachers ----------
DROP POLICY IF EXISTS teachers_select ON teachers;
CREATE POLICY teachers_select ON teachers
FOR SELECT USING (
  app_is_platform_admin()
  OR app_is_school_admin("schoolId")
  OR app_is_school_member("schoolId")
);
DROP POLICY IF EXISTS teachers_write_school_admin ON teachers;
CREATE POLICY teachers_write_school_admin ON teachers
FOR ALL USING (app_is_platform_admin() OR app_is_school_admin("schoolId"))
WITH CHECK (app_is_platform_admin() OR app_is_school_admin("schoolId"));

DROP POLICY IF EXISTS class_teachers_select ON class_teachers;
CREATE POLICY class_teachers_select ON class_teachers
FOR SELECT USING (
  EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND (
    app_is_platform_admin() OR app_is_school_admin(c."schoolId") OR app_is_class_member(c.id)
  ))
);
DROP POLICY IF EXISTS class_teachers_write ON class_teachers;
CREATE POLICY class_teachers_write ON class_teachers
FOR ALL USING (
  EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND (
    app_is_platform_admin() OR app_is_school_admin(c."schoolId") OR app_is_class_admin(c.id)
  ))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND (
    app_is_platform_admin() OR app_is_school_admin(c."schoolId") OR app_is_class_admin(c.id)
  ))
);

DROP POLICY IF EXISTS teacher_consents_select ON teacher_consents;
CREATE POLICY teacher_consents_select ON teacher_consents
FOR SELECT USING (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND (
    app_is_platform_admin() OR app_is_school_admin(t."schoolId") OR app_is_school_member(t."schoolId")
  ))
);
DROP POLICY IF EXISTS teacher_consents_write ON teacher_consents;
CREATE POLICY teacher_consents_write ON teacher_consents
FOR ALL USING (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND (
    app_is_platform_admin() OR app_is_school_admin(t."schoolId")
  ))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND (
    app_is_platform_admin() OR app_is_school_admin(t."schoolId")
  ))
);

-- ---------- family_consent_requests ----------
-- AccÃ¨s public par token gÃ©rÃ© cÃ´tÃ© serveur (service role) ; ici on limite aux admins concernÃ©s.
DROP POLICY IF EXISTS family_requests_select ON family_consent_requests;
CREATE POLICY family_requests_select ON family_consent_requests
FOR SELECT USING (
  app_is_platform_admin()
  OR "requestedById" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND app_is_school_admin(t."schoolId"))
);
DROP POLICY IF EXISTS family_requests_insert ON family_consent_requests;
CREATE POLICY family_requests_insert ON family_consent_requests
FOR INSERT WITH CHECK (
  app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND app_is_school_admin(t."schoolId"))
);
DROP POLICY IF EXISTS family_requests_update ON family_consent_requests;
CREATE POLICY family_requests_update ON family_consent_requests
FOR UPDATE USING (
  app_is_platform_admin()
  OR "requestedById" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND app_is_school_admin(t."schoolId"))
)
WITH CHECK (
  app_is_platform_admin()
  OR "requestedById" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = "teacherId" AND app_is_school_admin(t."schoolId"))
);

-- ---------- role_requests ----------
DROP POLICY IF EXISTS role_requests_select ON role_requests;
CREATE POLICY role_requests_select ON role_requests
FOR SELECT USING (
  "userId" = app_current_user_id()
  OR app_is_platform_admin()
  OR ("classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
  OR ("schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
  OR ("roleType" = 'ADMIN_SCHOOL' AND app_is_platform_admin())
);
DROP POLICY IF EXISTS role_requests_insert ON role_requests;
CREATE POLICY role_requests_insert ON role_requests
FOR INSERT WITH CHECK (
  "userId" = app_current_user_id()
  AND (
    ("roleType" = 'ADMIN_CLASS' AND "classId" IS NOT NULL AND app_is_class_member("classId"))
    OR ("roleType" = 'ADMIN_SCHOOL' AND "schoolId" IS NOT NULL AND app_is_school_member("schoolId"))
  )
);
DROP POLICY IF EXISTS role_requests_update ON role_requests;
CREATE POLICY role_requests_update ON role_requests
FOR UPDATE USING (
  app_is_platform_admin()
  OR "userId" = app_current_user_id() -- cancel
  OR ("classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
  OR ("roleType" = 'ADMIN_SCHOOL' AND app_is_platform_admin())
)
WITH CHECK (
  app_is_platform_admin()
  OR "userId" = app_current_user_id()
  OR ("classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
);

-- ---------- role_assignments ----------
DROP POLICY IF EXISTS role_assignments_select ON role_assignments;
CREATE POLICY role_assignments_select ON role_assignments
FOR SELECT USING (
  "userId" = app_current_user_id()
  OR app_is_platform_admin()
  OR ("classId" IS NOT NULL AND (app_is_class_member("classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))))
  OR ("schoolId" IS NOT NULL AND (app_is_school_member("schoolId") OR app_is_school_admin("schoolId")))
);
DROP POLICY IF EXISTS role_assignments_insert ON role_assignments;
CREATE POLICY role_assignments_insert ON role_assignments
FOR INSERT WITH CHECK (
  app_is_platform_admin()
  OR ("role" IN ('ADMIN_CLASS') AND "classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
  OR ("role" IN ('CO_ADMIN_CLASS') AND "classId" IS NOT NULL AND app_is_class_admin("classId"))
  OR ("role" IN ('ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL') AND "schoolId" IS NOT NULL AND app_is_platform_admin())
);
DROP POLICY IF EXISTS role_assignments_update ON role_assignments;
CREATE POLICY role_assignments_update ON role_assignments
FOR UPDATE USING (
  app_is_platform_admin()
  OR ("classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
  OR ("classId" IS NOT NULL AND app_is_class_admin("classId"))
  OR ("userId" = app_current_user_id()) -- accept/decline own nomination
)
WITH CHECK (
  app_is_platform_admin()
  OR ("classId" IS NOT NULL AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId")))
  OR ("classId" IS NOT NULL AND app_is_class_admin("classId"))
  OR ("userId" = app_current_user_id())
);

-- ---------- walls ----------
DROP POLICY IF EXISTS walls_select ON walls;
CREATE POLICY walls_select ON walls
FOR SELECT USING (
  app_is_platform_admin()
  OR (type = 'GLOBAL' AND state IN ('ACTIVE','READ_ONLY') AND visibility = 'SITE_PUBLIC')
  OR (type = 'SCHOOL' AND "schoolId" IS NOT NULL AND (
      app_is_school_admin("schoolId") OR
      (state IN ('ACTIVE','READ_ONLY') AND (visibility = 'SITE_PUBLIC' OR (visibility = 'LYCEE_ONLY' AND app_is_school_member("schoolId"))))
  ))
  OR (type = 'CLASS_PUBLIC' AND "classId" IS NOT NULL AND (
      app_is_class_admin("classId")
      OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
      OR (state IN ('ACTIVE','READ_ONLY') AND (
            visibility = 'SITE_PUBLIC'
            OR (visibility = 'LYCEE_ONLY' AND EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_member(c."schoolId")))
            OR visibility = 'LINK_ONLY' -- token validated in app layer
      ))
  ))
  OR (type = 'CLASS_PRIVATE' AND "classId" IS NOT NULL AND (
      app_is_class_member("classId")
      OR app_is_class_admin("classId")
      OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  ))
);
DROP POLICY IF EXISTS walls_insert ON walls;
CREATE POLICY walls_insert ON walls
FOR INSERT WITH CHECK (
  app_is_platform_admin()
  OR (type IN ('CLASS_PRIVATE','CLASS_PUBLIC') AND "classId" IS NOT NULL AND (app_is_class_admin("classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))))
  OR (type = 'SCHOOL' AND "schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
);
DROP POLICY IF EXISTS walls_update ON walls;
CREATE POLICY walls_update ON walls
FOR UPDATE USING (
  app_is_platform_admin()
  OR (type IN ('CLASS_PRIVATE','CLASS_PUBLIC') AND "classId" IS NOT NULL AND (app_is_class_admin("classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))))
  OR (type = 'SCHOOL' AND "schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
)
WITH CHECK (
  app_is_platform_admin()
  OR (type IN ('CLASS_PRIVATE','CLASS_PUBLIC') AND "classId" IS NOT NULL AND (app_is_class_admin("classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))))
  OR (type = 'SCHOOL' AND "schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
);

DROP POLICY IF EXISTS wall_state_changes_select ON wall_state_changes;
CREATE POLICY wall_state_changes_select ON wall_state_changes
FOR SELECT USING (
  app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM walls w WHERE w.id = "wallId" AND (
    (w."classId" IS NOT NULL AND (app_is_class_member(w."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = w."classId" AND app_is_school_admin(c."schoolId"))))
    OR (w."schoolId" IS NOT NULL AND app_is_school_member(w."schoolId"))
    OR w.type = 'GLOBAL'
  ))
);
DROP POLICY IF EXISTS wall_state_changes_insert ON wall_state_changes;
CREATE POLICY wall_state_changes_insert ON wall_state_changes
FOR INSERT WITH CHECK ("changedById" = app_current_user_id());

-- ---------- media ----------
DROP POLICY IF EXISTS media_select ON media;
CREATE POLICY media_select ON media
FOR SELECT USING (
  app_is_platform_admin()
  OR "uploadedById" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR (status IN ('APPROVED','PUBLISHED') AND "deletedAt" IS NULL AND (
      (visibility = 'PRIVATE' AND app_is_class_member("classId"))
      OR (visibility = 'PUBLIC' AND EXISTS (
          SELECT 1 FROM media_wall_placements mwp
          JOIN walls w ON w.id = mwp."wallId"
          WHERE mwp."mediaId" = media.id AND mwp."isVisible" = true
            AND w.state IN ('ACTIVE','READ_ONLY')
      ))
  ))
);
DROP POLICY IF EXISTS media_insert ON media;
CREATE POLICY media_insert ON media
FOR INSERT WITH CHECK (
  "uploadedById" = app_current_user_id()
  AND app_is_class_member("classId")
);
DROP POLICY IF EXISTS media_update ON media;
CREATE POLICY media_update ON media
FOR UPDATE USING (
  "uploadedById" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM class_memberships cm WHERE cm."classId" = media."classId" AND cm."userId" = app_current_user_id() AND cm.status = 'ACTIVE') -- member (flag/report/moderation flow)
)
WITH CHECK (
  "uploadedById" = app_current_user_id()
  OR app_is_class_admin("classId")
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM class_memberships cm WHERE cm."classId" = media."classId" AND cm."userId" = app_current_user_id() AND cm.status = 'ACTIVE')
);

-- ---------- media_wall_placements ----------
DROP POLICY IF EXISTS placements_select ON media_wall_placements;
CREATE POLICY placements_select ON media_wall_placements
FOR SELECT USING (
  EXISTS (SELECT 1 FROM walls w WHERE w.id = "wallId" AND (
    app_is_platform_admin()
    OR (w.type = 'CLASS_PRIVATE' AND w."classId" IS NOT NULL AND (app_is_class_member(w."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = w."classId" AND app_is_school_admin(c."schoolId"))))
    OR (w.type = 'CLASS_PUBLIC' AND w.state IN ('ACTIVE','READ_ONLY'))
    OR (w.type IN ('SCHOOL','GLOBAL') AND w.state IN ('ACTIVE','READ_ONLY'))
  ))
);
DROP POLICY IF EXISTS placements_write ON media_wall_placements;
CREATE POLICY placements_write ON media_wall_placements
FOR ALL USING (
  EXISTS (SELECT 1 FROM walls w WHERE w.id = "wallId" AND (
    app_is_platform_admin()
    OR (w."classId" IS NOT NULL AND (app_is_class_admin(w."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = w."classId" AND app_is_school_admin(c."schoolId"))))
    OR (w."schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
    OR (w."classId" IS NOT NULL AND app_is_class_member(w."classId"))
  ))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM walls w WHERE w.id = "wallId" AND (
    app_is_platform_admin()
    OR (w."classId" IS NOT NULL AND (app_is_class_admin(w."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = w."classId" AND app_is_school_admin(c."schoolId"))))
    OR (w."schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
    OR (w."classId" IS NOT NULL AND app_is_class_member(w."classId"))
  ))
);

-- ---------- face detections / tags ----------
DROP POLICY IF EXISTS face_detections_select ON face_detections;
CREATE POLICY face_detections_select ON face_detections
FOR SELECT USING (
  EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (
    m."uploadedById" = app_current_user_id() OR app_is_class_admin(m."classId") OR app_is_platform_admin()
    OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId"))
  ))
);
DROP POLICY IF EXISTS face_detections_insert_service ON face_detections;
CREATE POLICY face_detections_insert_service ON face_detections
FOR INSERT WITH CHECK (app_is_platform_admin() OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND app_is_class_admin(m."classId")));

DROP POLICY IF EXISTS tag_suggestions_select ON media_tag_suggestions;
CREATE POLICY tag_suggestions_select ON media_tag_suggestions
FOR SELECT USING (
  "suggestedUserId" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (m."uploadedById" = app_current_user_id() OR app_is_class_admin(m."classId") OR app_is_class_member(m."classId")))
  OR app_is_platform_admin()
);
DROP POLICY IF EXISTS tag_suggestions_update_own ON media_tag_suggestions;
CREATE POLICY tag_suggestions_update_own ON media_tag_suggestions
FOR UPDATE USING (
  "suggestedUserId" = app_current_user_id()
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = media_tag_suggestions."mediaId" AND app_is_class_admin(m."classId"))
)
WITH CHECK (
  "suggestedUserId" = app_current_user_id()
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = media_tag_suggestions."mediaId" AND app_is_class_admin(m."classId"))
);
DROP POLICY IF EXISTS tag_suggestions_insert ON media_tag_suggestions;
CREATE POLICY tag_suggestions_insert ON media_tag_suggestions
FOR INSERT WITH CHECK (app_is_platform_admin() OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR m."uploadedById" = app_current_user_id())));

DROP POLICY IF EXISTS media_tags_select ON media_tags;
CREATE POLICY media_tags_select ON media_tags
FOR SELECT USING (EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_member(m."classId") OR app_is_platform_admin())));
DROP POLICY IF EXISTS media_tags_insert ON media_tags;
CREATE POLICY media_tags_insert ON media_tags
FOR INSERT WITH CHECK ("createdById" = app_current_user_id());
DROP POLICY IF EXISTS media_tags_delete ON media_tags;
CREATE POLICY media_tags_delete ON media_tags
FOR DELETE USING (
  "createdById" = app_current_user_id()
  OR app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = media_tags."mediaId" AND app_is_class_admin(m."classId"))
);

-- ---------- comments ----------
DROP POLICY IF EXISTS comments_select ON comments;
CREATE POLICY comments_select ON comments
FOR SELECT USING (
  status = 'VISIBLE'
  OR "authorId" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR app_is_platform_admin()))
);
DROP POLICY IF EXISTS comments_insert ON comments;
CREATE POLICY comments_insert ON comments
FOR INSERT WITH CHECK (
  "authorId" = app_current_user_id()
  AND EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND app_is_class_member(m."classId") AND m.status IN ('APPROVED','PUBLISHED'))
);
DROP POLICY IF EXISTS comments_update ON comments;
CREATE POLICY comments_update ON comments
FOR UPDATE USING (
  "authorId" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR app_is_platform_admin()))
)
WITH CHECK (
  "authorId" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR app_is_platform_admin()))
);

-- ---------- reconstructions ----------
DROP POLICY IF EXISTS reconstructions_select ON reconstructions;
CREATE POLICY reconstructions_select ON reconstructions
FOR SELECT USING (
  app_is_platform_admin()
  OR app_is_class_admin("classId")
  OR app_is_class_member("classId")
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))
  OR (status = 'PUBLISHED' AND app_is_class_member("classId"))
);
DROP POLICY IF EXISTS reconstructions_insert ON reconstructions;
CREATE POLICY reconstructions_insert ON reconstructions
FOR INSERT WITH CHECK ((app_is_class_admin("classId") OR app_is_class_member("classId")) AND "createdById" = app_current_user_id());
DROP POLICY IF EXISTS reconstructions_update ON reconstructions;
CREATE POLICY reconstructions_update ON reconstructions
FOR UPDATE USING (
  app_is_platform_admin()
  OR app_is_class_admin("classId")
  OR app_is_class_member("classId")
)
WITH CHECK (
  app_is_platform_admin()
  OR app_is_class_admin("classId")
  OR app_is_class_member("classId")
);

DROP POLICY IF EXISTS reconstruction_participants_select ON reconstruction_participants;
CREATE POLICY reconstruction_participants_select ON reconstruction_participants
FOR SELECT USING (
  EXISTS (SELECT 1 FROM reconstructions r WHERE r.id = "reconstructionId" AND (
    app_is_platform_admin() OR app_is_class_admin(r."classId") OR (r.status = 'PUBLISHED' AND app_is_class_member(r."classId"))
  ))
);
DROP POLICY IF EXISTS reconstruction_participants_write ON reconstruction_participants;
CREATE POLICY reconstruction_participants_write ON reconstruction_participants
FOR ALL USING (
  EXISTS (SELECT 1 FROM reconstructions r WHERE r.id = "reconstructionId" AND (app_is_class_admin(r."classId") OR app_is_class_member(r."classId") OR app_is_platform_admin()))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM reconstructions r WHERE r.id = "reconstructionId" AND (app_is_class_admin(r."classId") OR app_is_class_member(r."classId") OR app_is_platform_admin()))
);

-- ---------- teacher_votes ----------
DROP POLICY IF EXISTS teacher_votes_select ON teacher_votes;
CREATE POLICY teacher_votes_select ON teacher_votes
FOR SELECT USING (app_is_class_member("classId") OR app_is_class_admin("classId") OR app_is_platform_admin());
DROP POLICY IF EXISTS teacher_votes_insert ON teacher_votes;
CREATE POLICY teacher_votes_insert ON teacher_votes
FOR INSERT WITH CHECK ("voterUserId" = app_current_user_id() AND app_is_class_member("classId"));
DROP POLICY IF EXISTS teacher_votes_delete ON teacher_votes;
CREATE POLICY teacher_votes_delete ON teacher_votes
FOR DELETE USING ("voterUserId" = app_current_user_id() OR app_is_platform_admin());

-- ---------- reports / moderation ----------
DROP POLICY IF EXISTS reports_select ON reports;
CREATE POLICY reports_select ON reports
FOR SELECT USING (
  "reporterId" = app_current_user_id()
  OR "handledById" = app_current_user_id()
  OR app_is_platform_admin()
  OR ("mediaId" IS NOT NULL AND EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId")))))
);
DROP POLICY IF EXISTS reports_insert ON reports;
CREATE POLICY reports_insert ON reports
FOR INSERT WITH CHECK ("reporterId" = app_current_user_id());
DROP POLICY IF EXISTS reports_update ON reports;
CREATE POLICY reports_update ON reports
FOR UPDATE USING (
  app_is_platform_admin()
  OR "handledById" = app_current_user_id()
  OR ("mediaId" IS NOT NULL AND EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId")))))
)
WITH CHECK (
  app_is_platform_admin()
  OR "handledById" = app_current_user_id()
  OR ("mediaId" IS NOT NULL AND EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId")))))
);

DROP POLICY IF EXISTS moderation_actions_select ON moderation_actions;
CREATE POLICY moderation_actions_select ON moderation_actions
FOR SELECT USING (
  app_is_platform_admin()
  OR "actorId" = app_current_user_id()
);
DROP POLICY IF EXISTS moderation_actions_insert ON moderation_actions;
CREATE POLICY moderation_actions_insert ON moderation_actions
FOR INSERT WITH CHECK ("actorId" = app_current_user_id());

-- ---------- audit_logs ----------
-- Lecture restreinte ; Ã©criture via service/app transaction.
DROP POLICY IF EXISTS audit_logs_select ON audit_logs;
CREATE POLICY audit_logs_select ON audit_logs
FOR SELECT USING (
  app_is_platform_admin()
  OR ("schoolId" IS NOT NULL AND app_is_school_admin("schoolId"))
  OR ("classId" IS NOT NULL AND (app_is_class_admin("classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = "classId" AND app_is_school_admin(c."schoolId"))))
  OR ("actorId" = app_current_user_id())
);
DROP POLICY IF EXISTS audit_logs_insert ON audit_logs;
CREATE POLICY audit_logs_insert ON audit_logs
FOR INSERT WITH CHECK (
  "actorId" = app_current_user_id() OR app_is_platform_admin()
);

-- ---------- notifications ----------
DROP POLICY IF EXISTS notifications_select ON notifications;
CREATE POLICY notifications_select ON notifications
FOR SELECT USING ("userId" = app_current_user_id() OR app_is_platform_admin());
DROP POLICY IF EXISTS notifications_update ON notifications;
CREATE POLICY notifications_update ON notifications
FOR UPDATE USING ("userId" = app_current_user_id())
WITH CHECK ("userId" = app_current_user_id());
DROP POLICY IF EXISTS notifications_insert ON notifications;
CREATE POLICY notifications_insert ON notifications
FOR INSERT WITH CHECK (app_is_platform_admin() OR "userId" = app_current_user_id());

-- ---------- ethics charter ----------
DROP POLICY IF EXISTS charter_versions_select ON ethics_charter_versions;
CREATE POLICY charter_versions_select ON ethics_charter_versions
FOR SELECT USING ("isActive" = true OR app_is_platform_admin());
DROP POLICY IF EXISTS charter_versions_write ON ethics_charter_versions;
CREATE POLICY charter_versions_write ON ethics_charter_versions
FOR ALL USING (app_is_platform_admin()) WITH CHECK (app_is_platform_admin());

DROP POLICY IF EXISTS charter_acceptances_select ON charter_acceptances;
CREATE POLICY charter_acceptances_select ON charter_acceptances
FOR SELECT USING ("userId" = app_current_user_id() OR app_is_platform_admin());
DROP POLICY IF EXISTS charter_acceptances_insert ON charter_acceptances;
CREATE POLICY charter_acceptances_insert ON charter_acceptances
FOR INSERT WITH CHECK ("userId" = app_current_user_id());

-- ---------- vector_documents (ChromaDB sync metadata) ----------
ALTER TABLE vector_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE vector_documents FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vector_documents_select_admin ON vector_documents;
CREATE POLICY vector_documents_select_admin ON vector_documents
FOR SELECT USING (app_is_platform_admin());

DROP POLICY IF EXISTS vector_documents_write_service ON vector_documents;
CREATE POLICY vector_documents_write_service ON vector_documents
FOR ALL USING (app_is_platform_admin())
WITH CHECK (app_is_platform_admin());
-- Note: en production, l'Ã©criture est faite par le service role (BYPASSRLS) / worker.

-- ---------- media_promotions ----------
ALTER TABLE media_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_promotions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS media_promotions_select ON media_promotions;
CREATE POLICY media_promotions_select ON media_promotions
FOR SELECT USING (
  app_is_platform_admin()
  OR "requestedById" = app_current_user_id()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId"))))
);
DROP POLICY IF EXISTS media_promotions_insert ON media_promotions;
CREATE POLICY media_promotions_insert ON media_promotions
FOR INSERT WITH CHECK ("requestedById" = app_current_user_id());
DROP POLICY IF EXISTS media_promotions_update ON media_promotions;
CREATE POLICY media_promotions_update ON media_promotions
FOR UPDATE USING (
  app_is_platform_admin()
  OR EXISTS (SELECT 1 FROM media m WHERE m.id = "mediaId" AND (app_is_class_admin(m."classId") OR EXISTS (SELECT 1 FROM classes c WHERE c.id = m."classId" AND app_is_school_admin(c."schoolId"))))
);


GRANT EXECUTE ON FUNCTION app_flag_media_for_report(text, text) TO app_role;

-- =====================================================
-- S2-auth (D7): NextAuth adapter uses PrismaAdapter(prisma) outside withRlsContext()
-- with database session strategy in prod. FORCE RLS would block adapter owner ops.
-- Keep RLS ENABLED (app_role remains scoped); remove FORCE on adapter-managed tables.
-- =====================================================
ALTER TABLE verification_tokens NO FORCE ROW LEVEL SECURITY;
ALTER TABLE accounts NO FORCE ROW LEVEL SECURITY;
ALTER TABLE sessions NO FORCE ROW LEVEL SECURITY;
ALTER TABLE users NO FORCE ROW LEVEL SECURITY;


