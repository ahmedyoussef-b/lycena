export type MediaStatus = 'UPLOADED' | 'PENDING_MODERATION' | 'APPROVED' | 'PUBLISHED' | 'REJECTED' | 'FLAGGED' | 'REMOVED';

export type MediaEvent = 'QUEUE_MODERATION' | 'APPROVE' | 'PUBLISH' | 'REJECT' | 'FLAG' | 'REMOVE' | 'RESTORE';

const TRANSITIONS: Record<MediaStatus, Partial<Record<MediaEvent, MediaStatus>>> = {
  UPLOADED: { QUEUE_MODERATION: 'PENDING_MODERATION', APPROVE: 'APPROVED' },
  PENDING_MODERATION: { APPROVE: 'APPROVED', REJECT: 'REJECTED', FLAG: 'FLAGGED' },
  APPROVED: { PUBLISH: 'PUBLISHED', FLAG: 'FLAGGED', REMOVE: 'REMOVED' },
  PUBLISHED: { FLAG: 'FLAGGED', REMOVE: 'REMOVED' },
  REJECTED: {},
  FLAGGED: { APPROVE: 'APPROVED', REJECT: 'REJECTED', REMOVE: 'REMOVED' },
  REMOVED: { RESTORE: 'APPROVED' },
};

export function transitionMedia(current: MediaStatus, event: MediaEvent): MediaStatus {
  const next = TRANSITIONS[current][event];
  if (!next) throw new Error(`Invalid media transition: ${current} + ${event}`);
  return next;
}
