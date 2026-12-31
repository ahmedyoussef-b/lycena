import { expect, type Page } from '@playwright/test';

export async function loginAs(page: Page, email: string): Promise<void> {
  // NextAuth v5 credentials sign-in via CSRF + callback endpoint (works in JWT/test mode).
  const csrfRes = await page.request.get('/api/auth/csrf');
  expect(csrfRes.ok()).toBeTruthy();
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

  const res = await page.request.post('/api/auth/callback/test-credentials', {
    form: {
      csrfToken,
      email,
      json: 'true',
    },
  });
  // NextAuth may respond 200 with JSON or redirect; ensure cookie is set by visiting a page.
  expect(res.status()).toBeLessThan(500);

  await page.goto('/dashboard');
  // If auth failed we will be redirected to login; surface a clear error.
  if (page.url().includes('/login')) {
    throw new Error(`Test login failed for ${email}`);
  }
}
