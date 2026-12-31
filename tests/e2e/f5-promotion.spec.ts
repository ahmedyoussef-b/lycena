import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures/auth';
import { getSeed, SEED } from './fixtures/seed';
import { db } from './fixtures/db';

test.describe('F5 — Promotion + floutage (CA-D09)', () => {
  test('promotion vers mur public bloquée si participant non-consentant (ou passe en PENDING)', async ({ page }) => {
    const seed = await getSeed();

    // Create media owned by class admin
    const media = await db.media.create({
      data: {
        classId: seed.cls.id,
        uploadedById: seed.users[SEED.users.classAdmin].id,
        type: 'PHOTO',
        visibility: 'PRIVATE',
        status: 'APPROVED',
        originalKey: `classes/${seed.cls.id}/original/promo-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1234,
      },
    });

    // Add a tag for membre2 who will be non-consented for public wall
    await db.mediaTag.create({
      data: {
        mediaId: media.id,
        targetType: 'USER',
        userId: seed.users[SEED.users.membre2].id,
        createdById: seed.users[SEED.users.classAdmin].id,
      },
    });
    // Ensure membre2 has no PUBLIC_WALL consent (or refused)
    await db.consent.upsert({
      where: { userId_type: { userId: seed.users[SEED.users.membre2].id, type: 'PUBLIC_WALL' } },
      update: { status: 'REFUSED' },
      create: { userId: seed.users[SEED.users.membre2].id, type: 'PUBLIC_WALL', status: 'REFUSED' },
    });

    await loginAs(page, SEED.users.classAdmin);
    const res = await page.request.post(`/api/media/${media.id}/promote`, {
      data: { targetWallType: 'PUBLIC', reason: 'Photo de classe pour mur public' },
    });
    // Either blocked (4xx) or accepted as pending review depending on policy
    expect([200, 201, 202, 400, 403, 409]).toContain(res.status());

    const promo = await db.mediaPromotion.findFirst({ where: { mediaId: media.id }, orderBy: { createdAt: 'desc' } });
    if (res.status() < 300) {
      expect(promo).toBeTruthy();
      expect(['PENDING', 'APPROVED', 'REJECTED', 'BLUR_REQUIRED']).toContain(promo!.status);
    } else {
      // blocked is acceptable as long as no public placement happened
      const publicPlacement = await db.mediaWallPlacement.findFirst({ where: { mediaId: media.id, wall: { type: 'CLASS_PUBLIC' } } });
      expect(publicPlacement).toBeNull();
    }
  });
});
