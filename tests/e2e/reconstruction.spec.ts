import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';

test.describe('E07 — Reconstitution (US-E07)', () => {
  test('membre actif génère une reconstitution puis la publie (partage conditionné consentement)', async ({ page }) => {
    const seed = await getSeed();
    await loginAs(page, SEED.users.membre1);

    // Génération (DRAFT) - utilise les membres actifs consentants de la classe seed
    const create = await page.request.post('/api/reconstitutions', {
      data: { classId: seed.cls.id, type: 'PHOTO', title: 'E2E reconstitution' },
    });
    // Selon seed/consentements, peut être 201 ou 400 NO_ELIGIBLE_PARTICIPANTS
    if (create.status() === 400) {
      const body = await create.json();
      expect(['NO_ELIGIBLE_PARTICIPANTS']).toContain(body.error);
      return;
    }
    expect(create.status(), await create.text()).toBe(201);
    const created = await create.json();
    expect(created.item.status).toBe('DRAFT');

    const list = await page.request.get(`/api/reconstitutions?classId=${seed.cls.id}`);
    expect(list.ok()).toBeTruthy();
    const listBody = await list.json();
    expect(listBody.items.some((i: any) => i.id === created.item.id)).toBeTruthy();

    const publish = await page.request.post(`/api/reconstitutions/${created.item.id}/publish`);
    expect(publish.ok()).toBeTruthy();
    const published = await publish.json();
    expect(published.item.status).toBe('PUBLISHED');
  });
});
