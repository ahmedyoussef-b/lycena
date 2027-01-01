import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F4 — Rôles (CA-D07, CA-D08)', () => {
  test('CA-D07 : demande rôle admin classe + approbation admin lycée', async ({ page }) => {
    const seed = await getSeed();
    const requester = seed.users[SEED.users.membre1];

    // Fresh class with no active admin (respects "1 active admin per class" constraint).
    const cls2 = await db.class.upsert({
      where: { id: 'test-class-no-admin' },
      update: {},
      create: { id: 'test-class-no-admin', schoolId: seed.school.id, name: 'Classe Sans Admin', promoYear: 2024, slug: 'classe-sans-admin' },
    });
    await db.classMembership.upsert({
      where: { classId_userId: { classId: cls2.id, userId: requester.id } },
      update: { status: 'ACTIVE' },
      create: { classId: cls2.id, userId: requester.id, status: 'ACTIVE' },
    });

    await loginAs(page, SEED.users.membre1);
    const create = await page.request.post('/api/role-requests', {
      data: {
        roleType: 'ADMIN_CLASS',
        schoolId: seed.school.id,
        classId: cls2.id,
        reason: 'Je souhaite aider à gérer la classe de test pour organiser les souvenirs.',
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
      where: { userId: requester.id, role: 'ADMIN_CLASS', classId: cls2.id, status: 'ACTIVE' },
    });
    expect(assignment).toBeTruthy();
  });

  test('CA-D08 : demande rôle admin lycée + approbation admin plateforme', async ({ page }) => {
    const seed = await getSeed();
    const requester = seed.users[SEED.users.membre2];

    // Fresh school with no active school admin.
    const school2 = await db.school.upsert({
      where: { id: 'test-school-no-admin' },
      update: {},
      create: { id: 'test-school-no-admin', name: 'Lycée Sans Admin', city: 'Lyon', country: 'FR', slug: 'lycee-sans-admin' },
    });
    // Requester must be a school member (RLS policy requires it).
    const cls2 = await db.class.upsert({
      where: { id: 'test-class-school-no-admin' },
      update: {},
      create: { id: 'test-class-school-no-admin', schoolId: school2.id, name: 'Classe Sans Admin Lycée', promoYear: 2024, slug: 'classe-sans-admin-lycee' },
    });
    await db.classMembership.upsert({
      where: { classId_userId: { classId: cls2.id, userId: requester.id } },
      update: { status: 'ACTIVE' },
      create: { classId: cls2.id, userId: requester.id, status: 'ACTIVE' },
    });

    await loginAs(page, SEED.users.membre2);
    const create = await page.request.post('/api/role-requests', {
      data: {
        roleType: 'ADMIN_SCHOOL',
        schoolId: school2.id,
        reason: 'Je souhaite administrer le lycée de test pour accompagner les classes.',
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
