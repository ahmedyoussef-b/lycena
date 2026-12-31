import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F2 — Consentements granulaires (CA-D02, CA-D03)', () => {
  test('CA-D02 : consentements granulaires enregistrés + audit', async ({ page }) => {
    const seed = await getSeed();
    const user = seed.users[SEED.users.membre1];
    await loginAs(page, SEED.users.membre1);

    for (const type of ['IMAGE_RECONSTITUTION', 'VIDEO_RECONSTITUTION', 'PUBLIC_WALL', 'SCHOOL_WALL'] as const) {
      const res = await page.request.post('/api/consents', { data: { type, action: 'GRANT' } });
      expect(res.status(), `grant ${type}: ${await res.text()}`).toBeLessThan(300);
    }

    const consents = await db.consent.findMany({ where: { userId: user.id } });
    const grantedTypes = consents.filter((c) => c.status === 'CONSENTED').map((c) => c.type);
    expect(grantedTypes).toEqual(expect.arrayContaining(['IMAGE_RECONSTITUTION', 'VIDEO_RECONSTITUTION', 'PUBLIC_WALL', 'SCHOOL_WALL']));

    const history = await db.consentHistory.findMany({ where: { userId: user.id } });
    expect(history.length).toBeGreaterThan(0);
  });

  test('CA-D03 : refus définitif sur reconstitution vidéo/image IA ne peut pas redevenir GRANTED', async ({ page }) => {
    const seed = await getSeed();
    const user = seed.users[SEED.users.membre2];
    await loginAs(page, SEED.users.membre2);

    const refuse = await page.request.post('/api/consents', { data: { type: 'VIDEO_RECONSTITUTION', action: 'REFUSE' } });
    // idempotent on retry: may already be refused
    expect([200, 201, 409]).toContain(refuse.status());

    const regrant = await page.request.post('/api/consents', { data: { type: 'VIDEO_RECONSTITUTION', action: 'GRANT' } });
    // API should reject definitive refusal transition
    expect([400, 409, 403, 422]).toContain(regrant.status());

    const consent = await db.consent.findUnique({ where: { userId_type: { userId: user.id, type: 'VIDEO_RECONSTITUTION' } } });
    expect(consent?.status).toBe('REFUSED');
  });
});
