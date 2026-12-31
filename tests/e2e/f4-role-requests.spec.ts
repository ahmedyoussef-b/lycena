import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F4 — Rôles (CA-D07, CA-D08)', () => {
  test('CA-D07 : demande rôle admin classe + approbation admin lycée', async ({ page }) => {
    const seed = await getSeed();
    const requester = seed.users[SEED.users.membre1];

    await loginAs(page, SEED.users.membre1);
    const create = await page.request.post('/api/role-requests', {
      data: {
        requestedRole: 'ADMIN_CLASS',
        scopeType: 'CLASS',
        schoolId: seed.school.id,
        classId: seed.cls.id,
        reason: 'Je souhaite aider à gérer la classe de test.',
      },
    });
    expect(create.status(), await create.text()).toBeLessThan(300);
    const createdJson = await create.json();
    const reqId = createdJson.item?.id as string;
    expect(reqId).toBeTruthy();

    await loginAs(page, SEED.users.schoolAdmin);
    const approve = await page.request.post(`/api/role-requests/${reqId}/approve`, { data: { comment: 'ok' } });
    expect(approve.status(), await approve.text()).toBeLessThan(300);

    const updated = await db.roleRequest.findUnique({ where: { id: reqId } });
    expect(updated?.status).toBe('APPROVED');

    const assignment = await db.roleAssignment.findFirst({
      where: { userId: requester.id, role: 'ADMIN_CLASS', classId: seed.cls.id, status: 'ACTIVE' },
    });
    expect(assignment).toBeTruthy();
  });

  test('CA-D08 : demande rôle admin lycée + approbation admin plateforme', async ({ page }) => {
    const seed = await getSeed();
    const requester = seed.users[SEED.users.membre2];

    await loginAs(page, SEED.users.membre2);
    const create = await page.request.post('/api/role-requests', {
      data: {
        requestedRole: 'ADMIN_SCHOOL',
        scopeType: 'SCHOOL',
        schoolId: seed.school.id,
        reason: 'Je souhaite administrer le lycée de test.',
      },
    });
    expect(create.status(), await create.text()).toBeLessThan(300);
    const reqId = (await create.json()).item?.id as string;

    await loginAs(page, SEED.users.admin);
    const approve = await page.request.post(`/api/role-requests/${reqId}/approve`, { data: { comment: 'ok' } });
    expect(approve.status(), await approve.text()).toBeLessThan(300);

    const updated = await db.roleRequest.findUnique({ where: { id: reqId } });
    expect(updated?.status).toBe('APPROVED');
  });
});
