import { describe, it, expect } from 'vitest';
import { isEligibleForReconstitution } from '@/lib/reconstitution';

describe('reconstitution exclusion (US-E10 L1)', () => {
  it('exclut un user isDeleted=true', () => {
    expect(isEligibleForReconstitution({ isDeleted: true, excludedFromReconstitution: false })).toBe(false);
  });

  it('exclut un user excludedFromReconstitution=true', () => {
    expect(isEligibleForReconstitution({ isDeleted: false, excludedFromReconstitution: true })).toBe(false);
  });

  it('inclut un user actif normal', () => {
    expect(isEligibleForReconstitution({ isDeleted: false, excludedFromReconstitution: false })).toBe(true);
  });

  it('exclut null/undefined', () => {
    expect(isEligibleForReconstitution(null)).toBe(false);
    expect(isEligibleForReconstitution(undefined)).toBe(false);
  });
});
