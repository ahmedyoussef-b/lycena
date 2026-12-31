export type AppRole =
  | 'VISITOR'
  | 'MEMBER'
  | 'ADMIN_CLASS'
  | 'CO_ADMIN_CLASS'
  | 'ADMIN_SCHOOL'
  | 'CO_ADMIN_SCHOOL'
  | 'ADMIN_GENERAL';

export type Permission =
  | 'class_private:view'
  | 'class_private:post'
  | 'class_public:view'
  | 'class_public:configure'
  | 'school_wall:view'
  | 'school_wall:configure'
  | 'school_wall:propose'
  | 'global_wall:view'
  | 'global_wall:configure'
  | 'membership:validate'
  | 'role_request:create_admin_class'
  | 'role_request:create_admin_school'
  | 'role_request:decide_admin_class'
  | 'role_request:decide_admin_school'
  | 'reconstitution:create'
  | 'reconstitution:validate'
  | 'moderation:class'
  | 'moderation:school'
  | 'moderation:global'
  | 'consent_family:manage'
  | 'rgpd:access_logs';

// Matrix (Livrable A §7). Scope checks (same class/school) are enforced in services.
const MATRIX: Record<Permission, readonly AppRole[]> = {
  'class_private:view': ['MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'class_private:post': ['MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS'],
  'class_public:view': ['VISITOR', 'MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'class_public:configure': ['ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'school_wall:view': ['MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'school_wall:configure': ['ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'school_wall:propose': ['ADMIN_CLASS', 'CO_ADMIN_CLASS'],
  'global_wall:view': ['VISITOR', 'MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'global_wall:configure': ['ADMIN_GENERAL'],
  'membership:validate': ['ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'role_request:create_admin_class': ['MEMBER'],
  'role_request:create_admin_school': ['MEMBER', 'ADMIN_CLASS', 'CO_ADMIN_CLASS'],
  'role_request:decide_admin_class': ['ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'role_request:decide_admin_school': ['ADMIN_GENERAL'],
  'reconstitution:create': ['ADMIN_CLASS', 'CO_ADMIN_CLASS'],
  'reconstitution:validate': ['ADMIN_CLASS', 'CO_ADMIN_CLASS'],
  'moderation:class': ['ADMIN_CLASS', 'CO_ADMIN_CLASS', 'ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'moderation:school': ['ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'moderation:global': ['ADMIN_GENERAL'],
  'consent_family:manage': ['ADMIN_SCHOOL', 'CO_ADMIN_SCHOOL', 'ADMIN_GENERAL'],
  'rgpd:access_logs': ['ADMIN_SCHOOL', 'ADMIN_GENERAL'],
};

export function can(role: AppRole, permission: Permission): boolean {
  return MATRIX[permission].includes(role);
}

export function requirePermission(role: AppRole, permission: Permission): void {
  if (!can(role, permission)) {
    throw new Error(`FORBIDDEN:${permission}`);
  }
}
