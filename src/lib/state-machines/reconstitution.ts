export type ReconstructionStatus = 'DRAFT' | 'PENDING_VALIDATION' | 'VALIDATED' | 'PUBLISHED' | 'ARCHIVED' | 'REJECTED';

export type ReconstructionEvent = 'SUBMIT' | 'VALIDATE' | 'PUBLISH' | 'REJECT' | 'ARCHIVE' | 'REVISE';

const TRANSITIONS: Record<ReconstructionStatus, Partial<Record<ReconstructionEvent, ReconstructionStatus>>> = {
  DRAFT: { SUBMIT: 'PENDING_VALIDATION' },
  PENDING_VALIDATION: { VALIDATE: 'VALIDATED', REJECT: 'REJECTED' },
  VALIDATED: { PUBLISH: 'PUBLISHED' },
  PUBLISHED: { ARCHIVE: 'ARCHIVED' },
  ARCHIVED: {},
  REJECTED: { REVISE: 'DRAFT' },
};

export function transitionReconstruction(current: ReconstructionStatus, event: ReconstructionEvent): ReconstructionStatus {
  const next = TRANSITIONS[current][event];
  if (!next) throw new Error(`Invalid reconstruction transition: ${current} + ${event}`);
  return next;
}
