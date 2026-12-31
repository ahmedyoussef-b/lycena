import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F3 — Média, tags, modération (CA-D05, CA-D06)', () => {
  test('CA-D05 : upload finalize + média créé + placement mur privé', async ({ page }) => {
    const seed = await getSeed();
    await loginAs(page, SEED.users.membre1);

    // Create a media row directly to simulate signed upload completion (R2 mocked in app)
    const media = await db.media.create({
      data: {
        classId: seed.cls.id,
        uploadedById: seed.users[SEED.users.membre1].id,
        type: 'PHOTO',
        visibility: 'PRIVATE',
        status: 'UPLOADED',
        originalKey: `classes/${seed.cls.id}/original/test-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1234,
      },
    });

    const finalize = await page.request.post(`/api/media/${media.id}/finalize`, {
      data: { checksum: 'test-checksum', width: 1, height: 1 },
    });
    expect(finalize.status(), await finalize.text()).toBeLessThan(300);

    const updated = await db.media.findUnique({ where: { id: media.id } });
    expect(updated).toBeTruthy();
    expect(['APPROVED', 'PUBLISHED', 'PENDING_MODERATION']).toContain(updated!.status);

    const placement = await db.mediaWallPlacement.findFirst({ where: { mediaId: media.id } });
    expect(placement).toBeTruthy();
  });

  test('CA-D06 : signalement média -> report créé', async ({ page }) => {
    const seed = await getSeed();
    let media = await db.media.findFirst({ where: { classId: seed.cls.id } });
    if (!media) {
      media = await db.media.create({
        data: {
          classId: seed.cls.id,
          uploadedById: seed.users[SEED.users.membre1].id,
          type: 'PHOTO',
          visibility: 'PRIVATE',
          status: 'APPROVED',
          originalKey: `classes/${seed.cls.id}/original/report-${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          sizeBytes: 1234,
        },
      });
    }
    expect(media).toBeTruthy();

    await loginAs(page, SEED.users.membre2);
    const report = await page.request.post(`/api/media/${media!.id}/report`, {
      data: { reason: 'SPAM', details: 'test signalement' },
    });
    expect(report.status(), await report.text()).toBeLessThan(300);

    const created = await db.report.findFirst({ where: { mediaId: media!.id, reporterId: seed.users[SEED.users.membre2].id } });
    expect(created).toBeTruthy();
  });
});
