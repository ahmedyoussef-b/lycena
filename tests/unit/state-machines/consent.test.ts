import { describe, expect, it } from 'vitest';
import { transitionConsent } from '@/lib/state-machines/consent';

describe('consent state machine', () => {
  it('allows PENDING -> CONSENTED', () => {
    expect(transitionConsent('PENDING', 'GRANT')).toBe('CONSENTED');
  });

  it('allows CONSENTED -> REVOKED', () => {
    expect(transitionConsent('CONSENTED', 'REVOKE')).toBe('REVOKED');
  });

  it('rejects transitions from definitive REFUSED (R-C02)', () => {
    expect(() => transitionConsent('REFUSED', 'GRANT')).toThrow();
  });

  it('allows REVOKED -> CONSENTED (re-consent)', () => {
    expect(transitionConsent('REVOKED', 'GRANT')).toBe('CONSENTED');
  });
});
