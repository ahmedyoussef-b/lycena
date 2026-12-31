import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F6 — RGPD (US-E10)', () => {
  test('export puis suppression/anonymisation du compte', async ({ page }) => {
    // Create a disposable user for deletion test
    const email = `delete-me-${Date.now()}@test.local`;
    const user = await db.user.create({
      data: { email, name: 'Delete Me', emailVerified: new Date() },
    });

    await loginAs(page, email);

    const exportRes = await page.request.get('/api/account/export');
    expect(exportRes.status(), await exportRes.text()).toBe(200);
    const data = await exportRes.json();
    expect(data.user.email).toBe(email);
    expect(data.user.id).toBe(user.id);

    const delRes = await page.request.delete('/api/account');
    expect(delRes.status(), await delRes.text()).toBe(200);

    const updated = await db.user.findUnique({ where: { id: user.id } });
    expect(updated).toBeTruthy();
    expect(updated!.isDeleted).toBe(true);
    expect(updated!.excludedFromReconstitution).toBe(true);
    expect(updated!.email).toBe(`deleted-${user.id}@invalid.local`);
    expect(updated!.name).toBe('Utilisateur supprimé');

    // Session should be gone
    const sessions = await db.session.findMany({ where: { userId: user.id } });
    expect(sessions.length).toBe(0);
  });
});
