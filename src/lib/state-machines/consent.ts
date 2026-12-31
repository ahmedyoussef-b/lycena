export type ConsentStatus =
  | 'PENDING'
  | 'CONSENTED'
  | 'REFUSED'
  | 'REVOKED'
  | 'DECEASED_FAMILY_CONSENTED'
  | 'DECEASED_NO_CONSENT'
  | 'UNREACHABLE';

export type ConsentEvent =
  | 'GRANT'
  | 'REFUSE'
  | 'REVOKE'
  | 'FAMILY_GRANT'
  | 'FAMILY_REFUSE'
  | 'MARK_UNREACHABLE'
  | 'RECONTACT';

const TRANSITIONS: Record<ConsentStatus, Partial<Record<ConsentEvent, ConsentStatus>>> = {
  PENDING: { GRANT: 'CONSENTED', REFUSE: 'REFUSED', FAMILY_GRANT: 'DECEASED_FAMILY_CONSENTED', FAMILY_REFUSE: 'DECEASED_NO_CONSENT', MARK_UNREACHABLE: 'UNREACHABLE' },
  CONSENTED: { REVOKE: 'REVOKED', REFUSE: 'REFUSED' },
  REFUSED: {}, // définitif (R-C02)
  REVOKED: { GRANT: 'CONSENTED', REFUSE: 'REFUSED' },
  DECEASED_FAMILY_CONSENTED: { REVOKE: 'REVOKED' },
  DECEASED_NO_CONSENT: {}, // définitif
  UNREACHABLE: { RECONTACT: 'PENDING', GRANT: 'CONSENTED', REFUSE: 'REFUSED' },
};

export function transitionConsent(current: ConsentStatus, event: ConsentEvent): ConsentStatus {
  const next = TRANSITIONS[current][event];
  if (!next) throw new Error(`Invalid consent transition: ${current} + ${event}`);
  return next;
}

export function canTransitionConsent(current: ConsentStatus, event: ConsentEvent): boolean {
  return Boolean(TRANSITIONS[current][event]);
}
