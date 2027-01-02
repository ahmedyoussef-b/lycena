import { describe, it, expect } from 'vitest';
import { transitionWall } from '@/lib/state-machines/wall';

describe('wall state machine (US-AC03)', () => {
  it('ACTIVE -> READ_ONLY -> DISABLED -> ARCHIVED', () => {
    expect(transitionWall('ACTIVE', 'SET_READ_ONLY')).toBe('READ_ONLY');
    expect(transitionWall('READ_ONLY', 'DISABLE')).toBe('DISABLED');
    expect(transitionWall('DISABLED', 'ARCHIVE')).toBe('ARCHIVED');
  });

  it('allows reactivation from ARCHIVED to READ_ONLY (exceptional, traced)', () => {
    expect(transitionWall('ARCHIVED', 'REACTIVATE')).toBe('READ_ONLY');
  });

  it('allows enable back to ACTIVE from READ_ONLY/DISABLED', () => {
    expect(transitionWall('READ_ONLY', 'ENABLE')).toBe('ACTIVE');
    expect(transitionWall('DISABLED', 'ENABLE')).toBe('ACTIVE');
  });

  it('rejects invalid transitions', () => {
    expect(() => transitionWall('ACTIVE', 'REACTIVATE')).toThrow();
    expect(() => transitionWall('ARCHIVED', 'ENABLE')).toThrow();
    expect(() => transitionWall('DISABLED', 'SET_READ_ONLY')).toThrow();
  });
});
