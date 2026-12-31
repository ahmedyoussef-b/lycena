import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F1 — Membership & sponsorship (CA-D01)', () => {
  test('inscription -> demande adhesion -> 2 parrainages -> ACTIVE', async ({ page }) => {
    const seed = await getSeed();
    const pending = seed.users[SEED.users.pending];

    // Ensure pending membership exists (seed-test creates it).
    const membership = await db.classMembership.findUnique({
      where: { classId_userId: { classId: seed.cls.id, userId: pending.id } },
    });
    expect(membership).toBeTruthy();
    // Reset to PENDING for idempotence
    await db.sponsorship.deleteMany({ where: { targetMembershipId: membership!.id } });
    await db.classMembership.update({ where: { id: membership!.id }, data: { status: 'PENDING', approvedAt: null, rejectedAt: null, rejectionReason: null } });

    // Sponsor 1 approves via API
    await loginAs(page, SEED.users.classAdmin);
    const r1 = await page.request.post('/api/sponsorships', {
      data: { targetMembershipId: membership!.id, decision: 'APPROVE', comment: 'ok' },
    });
    expect(r1.status(), await r1.text()).toBeLessThan(300);

    // Sponsor 2 approves via API
    await loginAs(page, SEED.users.membre1);
    const r2 = await page.request.post('/api/sponsorships', {
      data: { targetMembershipId: membership!.id, decision: 'APPROVE', comment: 'ok' },
    });
    expect(r2.status(), await r2.text()).toBeLessThan(300);

    const updated = await db.classMembership.findUnique({ where: { id: membership!.id } });
    expect(updated?.status).toBe('ACTIVE');

    // UI reflects active membership
    await loginAs(page, SEED.users.pending);
    await page.goto(`/classes/${seed.cls.id}`);
    await expect(page.getByText(/Membres|Photos|Mur privé/i).first()).toBeVisible();
  });
});
