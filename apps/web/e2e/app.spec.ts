import { expect, test, type Page } from '@playwright/test';

// Each run signs up a fresh account, so tests never depend on old data.
const account = {
  name: 'E2E Tester',
  email: `e2e-${Date.now()}@skillswap.test`,
  password: 'e2e-password-123',
};

async function logIn(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test('public pages load for signed-out visitors', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();

  await page.goto('/skills');
  await page.getByRole('link', { name: /^Learn / }).first().click();
  await expect(page).toHaveURL(/\/skills\/.+/);
  await expect(page.locator('h1')).toContainText('free by swapping skills');

  expect((await page.request.get('/sitemap.xml')).ok()).toBe(true);
  expect((await page.request.get('/manifest.webmanifest')).ok()).toBe(true);
});

test.describe.serial('a new member', () => {
  test('signs up and lands on the dashboard', async ({ page }) => {
    await page.goto('/signup');
    await page.getByLabel('Your name').fill(account.name);
    await page.getByLabel('Email').fill(account.email);
    await page.getByLabel('Password').fill(account.password);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/of \d+ done/)).toBeVisible();
  });

  test('posts a skill request and takes it down', async ({ page }) => {
    await logIn(page);
    await page.goto('/matches?tab=wanted');
    await page.getByLabel('Skill', { exact: true }).fill('Pottery');
    await page.getByLabel(/What you.re after/).fill('Hand building basics');
    await page.getByRole('button', { name: 'Post request' }).click();

    const post = page.getByRole('listitem').filter({ hasText: 'Hand building basics' });
    await expect(post).toContainText('Pottery');
    await post.getByRole('button', { name: 'Take down' }).click();
    await expect(post).toHaveCount(0);
  });

  test('finds an invite link on the profile and signs out', async ({ page }) => {
    await logIn(page);
    await page.goto('/profile');
    await expect(page.getByLabel('Your invite link')).toHaveValue(/\/signup\?ref=[0-9a-f-]{36}$/);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).not.toHaveURL(/\/dashboard|\/profile/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});
