import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('FAM — Consentement famille (US-FAM01)', () => {
  test('admin lycée crée une demande, la famille approuve via token', async ({ page }) => {
    const seed = await getSeed();

    await db.roleAssignment.deleteMany({ where: { schoolId: seed.school.id, role: 'ADMIN_SCHOOL', status: 'ACTIVE' } });
    await db.roleAssignment.create({
      data: {
        id: 'test-ra-school-admin-fam',
        userId: seed.users[SEED.users.schoolAdmin].id,
        role: 'ADMIN_SCHOOL',
        scopeType: 'SCHOOL',
        schoolId: seed.school.id,
        status: 'ACTIVE',
        assignedById: seed.users[SEED.users.admin].id,
      },
    });

    const teacher = await db.teacher.upsert({
      where: { id: 'test-teacher-fam-1' },
      update: {},
      create: {
        id: 'test-teacher-fam-1',
        schoolId: seed.school.id,
        firstName: 'Jean',
        lastName: 'Dupont',
        lifeStatus: 'DECEASED',
      },
    });

    await loginAs(page, SEED.users.schoolAdmin);
    const create = await page.request.post('/api/family-consent', {
      data: {
        targetType: 'TEACHER',
        teacherId: teacher.id,
        schoolId: seed.school.id,
        familyName: 'Marie Dupont',
        familyEmail: 'famille.dupont@test.local',
        relation: 'fille',
      },
    });
    expect(create.status(), await create.text()).toBe(201);
    const createdJson = await create.json();
    expect(createdJson.item?.id).toBeTruthy();
    expect(createdJson.magicLink).toContain('/family-consent/');

    const token = createdJson.magicLink.split('/family-consent/')[1];
    expect(token).toBeTruthy();

    const getRes = await page.request.get(`/api/family-consent/${token}`);
    expect(getRes.status(), await getRes.text()).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.item.familyName).toBe('Marie Dupont');
    expect(getJson.item.status).toBe('VIEWED');

    const decide = await page.request.post(`/api/family-consent/${token}`, {
      data: { decision: 'APPROVE', decisionNote: 'accord famille' },
    });
    expect(decide.status(), await decide.text()).toBe(200);
    const decideJson = await decide.json();
    expect(decideJson.item.status).toBe('APPROVED');

    const reqRow = await db.familyConsentRequest.findUnique({ where: { id: createdJson.item.id } });
    expect(reqRow?.status).toBe('APPROVED');
    expect(reqRow?.decision).toBe('DECEASED_FAMILY_CONSENTED');
    expect(reqRow?.decidedAt).toBeTruthy();

    const teacherConsent = await db.teacherConsent.findUnique({ where: { teacherId: teacher.id } });
    expect(teacherConsent?.status).toBe('DECEASED_FAMILY_CONSENTED');

    const audit = await db.auditLog.findFirst({
      where: { entityType: 'FamilyConsentRequest', entityId: createdJson.item.id, action: 'CONSENT_CHANGE' },
    });
    expect(audit).toBeTruthy();
  });

  test('famille refuse via token — refus enregistré', async ({ page }) => {
    const seed = await getSeed();

    await db.roleAssignment.deleteMany({ where: { schoolId: seed.school.id, role: 'ADMIN_SCHOOL', status: 'ACTIVE' } });
    await db.roleAssignment.create({
      data: {
        id: 'test-ra-school-admin-fam',
        userId: seed.users[SEED.users.schoolAdmin].id,
        role: 'ADMIN_SCHOOL',
        scopeType: 'SCHOOL',
        schoolId: seed.school.id,
        status: 'ACTIVE',
        assignedById: seed.users[SEED.users.admin].id,
      },
    });

    const teacher = await db.teacher.upsert({
      where: { id: 'test-teacher-fam-2' },
      update: {},
      create: {
        id: 'test-teacher-fam-2',
        schoolId: seed.school.id,
        firstName: 'Paul',
        lastName: 'Martin',
        lifeStatus: 'DECEASED',
      },
    });

    await loginAs(page, SEED.users.schoolAdmin);
    const create = await page.request.post('/api/family-consent', {
      data: {
        targetType: 'TEACHER',
        teacherId: teacher.id,
        schoolId: seed.school.id,
        familyName: 'Claire Martin',
        familyEmail: 'famille.martin@test.local',
        relation: 'épouse',
      },
    });
    expect(create.status(), await create.text()).toBe(201);
    const { magicLink, item } = await create.json();
    const token = magicLink.split('/family-consent/')[1];

    const decide = await page.request.post(`/api/family-consent/${token}`, {
      data: { decision: 'REJECT' },
    });
    expect(decide.status(), await decide.text()).toBe(200);

    const reqRow = await db.familyConsentRequest.findUnique({ where: { id: item.id } });
    expect(reqRow?.status).toBe('REJECTED');
    expect(reqRow?.decision).toBe('DECEASED_NO_CONSENT');

    const again = await page.request.post(`/api/family-consent/${token}`, { data: { decision: 'APPROVE' } });
    expect(again.status()).toBe(409);
  });
});
