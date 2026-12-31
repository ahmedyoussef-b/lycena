export type RoleRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'REVOKED';

export type RoleRequestEvent = 'APPROVE' | 'REJECT' | 'CANCEL' | 'EXPIRE' | 'REVOKE';

const TRANSITIONS: Record<RoleRequestStatus, Partial<Record<RoleRequestEvent, RoleRequestStatus>>> = {
  PENDING: { APPROVE: 'APPROVED', REJECT: 'REJECTED', CANCEL: 'CANCELLED', EXPIRE: 'EXPIRED' },
  APPROVED: { REVOKE: 'REVOKED' },
  REJECTED: {},
  CANCELLED: {},
  EXPIRED: {},
  REVOKED: {},
};

export function transitionRoleRequest(current: RoleRequestStatus, event: RoleRequestEvent): RoleRequestStatus {
  const next = TRANSITIONS[current][event];
  if (!next) throw new Error(`Invalid role request transition: ${current} + ${event}`);
  return next;
}
