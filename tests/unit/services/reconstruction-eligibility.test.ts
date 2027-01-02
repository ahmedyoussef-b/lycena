import { describe, it, expect } from 'vitest';
import { canIncludeParticipant, consentTypeForReconstruction } from '@/lib/services/reconstruction';

describe('reconstruction eligibility (US-E07)', () => {
  it('maps reconstruction type to consent type', () => {
    expect(consentTypeForReconstruction('PHOTO')).toBe('IMAGE_RECONSTITUTION');
    expect(consentTypeForReconstruction('VIDEO_SOUVENIR')).toBe('VIDEO_RECONSTITUTION');
  });

  it('includes active member with granted consent', () => {
    expect(canIncludeParticipant({
      membershipStatus: 'ACTIVE',
      user: { isDeleted: false, excludedFromReconstitution: false },
      consentStatus: 'CONSENTED',
    })).toEqual({ included: true, reason: null });
  });

  it('excludes non-active membership', () => {
    expect(canIncludeParticipant({
      membershipStatus: 'PENDING',
      user: { isDeleted: false, excludedFromReconstitution: false },
      consentStatus: 'CONSENTED',
    })).toEqual({ included: false, reason: 'MEMBERSHIP_NOT_ACTIVE' });
  });

  it('excludes deleted user (RGPD)', () => {
    expect(canIncludeParticipant({
      membershipStatus: 'ACTIVE',
      user: { isDeleted: true, excludedFromReconstitution: false },
      consentStatus: 'CONSENTED',
    })).toEqual({ included: false, reason: 'USER_EXCLUDED_OR_DELETED' });
  });

  it('excludes user who opted out of reconstitution (US-E10)', () => {
    expect(canIncludeParticipant({
      membershipStatus: 'ACTIVE',
      user: { isDeleted: false, excludedFromReconstitution: true },
      consentStatus: 'CONSENTED',
    })).toEqual({ included: false, reason: 'USER_EXCLUDED_OR_DELETED' });
  });

  it('excludes when consent is missing/refused/revoked', () => {
    for (const consentStatus of [null, undefined, 'REFUSED', 'REVOKED', 'PENDING']) {
      expect(canIncludeParticipant({
        membershipStatus: 'ACTIVE',
        user: { isDeleted: false, excludedFromReconstitution: false },
        consentStatus,
      })).toEqual({ included: false, reason: 'CONSENT_NOT_GRANTED' });
    }
  });
});
