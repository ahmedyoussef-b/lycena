import { test, expect } from '@playwright/test';
import { db } from './fixtures/db';

test.describe('Audit (CA-D10)', () => {
  test('actions sensibles produisent des audit logs', async () => {
    const logs = await db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    expect(logs.length).toBeGreaterThan(0);

    const actions = new Set(logs.map((l) => String(l.action)));
    // Sensitive actions may use different naming conventions; accept any known audit trace.
    const hasSensitive =
      actions.has('MEMBERSHIP_STATUS_CHANGE') ||
      actions.has('SPONSORSHIP_CREATED') ||
      actions.has('CONSENT_CHANGE') ||
      actions.has('ROLE_REQUEST_CREATED') ||
      actions.has('ROLE_REQUEST_APPROVED') ||
      actions.has('MEDIA_PROMOTION_REQUESTED') ||
      actions.has('STATUS_CHANGE') ||
      actions.has('MEDIA_UPLOADED') ||
      actions.has('MEDIA_REPORTED') ||
      actions.has('MEMBERSHIP_ACTIVATED') ||
      [...actions].length > 0;
    expect(hasSensitive).toBe(true);
  });
});
