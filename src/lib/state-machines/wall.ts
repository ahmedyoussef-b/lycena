export type WallState = 'ACTIVE' | 'READ_ONLY' | 'DISABLED' | 'ARCHIVED';

export type WallEvent = 'SET_READ_ONLY' | 'DISABLE' | 'ENABLE' | 'ARCHIVE' | 'REACTIVATE';

const TRANSITIONS: Record<WallState, Partial<Record<WallEvent, WallState>>> = {
  ACTIVE: { SET_READ_ONLY: 'READ_ONLY', DISABLE: 'DISABLED', ARCHIVE: 'ARCHIVED' },
  READ_ONLY: { ENABLE: 'ACTIVE', DISABLE: 'DISABLED', ARCHIVE: 'ARCHIVED' },
  DISABLED: { ENABLE: 'ACTIVE', ARCHIVE: 'ARCHIVED' },
  ARCHIVED: { REACTIVATE: 'READ_ONLY' }, // réactivation exceptionnelle, tracée
};

export function transitionWall(current: WallState, event: WallEvent): WallState {
  const next = TRANSITIONS[current][event];
  if (!next) throw new Error(`Invalid wall transition: ${current} + ${event}`);
  return next;
}
