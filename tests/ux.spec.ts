import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = ['/', '/ko/', '/about/', '/posts/', '/posts/first-post/', '/projects/', '/ko/projects/', '/projects/test-project/', '/nope/', '/admin/'];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });
    for (const path of pages) {
      test(`${path} has readable colours, labels and structure`, async ({ page }) => {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
      });
    }
  });
}

test('menu, buttons and filters are easy to tap', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ['/', '/posts/', '/projects/test-project/']) {
    await page.goto(path);
    const small = await page.locator('.top a, .filter a, .head a, .button, footer a').evaluateAll((links) => links
      .map((link) => ({ text: link.textContent, height: Math.round(link.getBoundingClientRect().height) }))
      .filter((link) => link.height < 40));
    expect(small, path).toEqual([]);
  }
});

test('the page works with the keyboard alone', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari only moves to links with Tab when a system setting is on.');
  await page.goto('/posts/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await expect(page.locator('.skip')).toBeInViewport();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('.filter a').first()).toBeFocused();
  while (!(await page.locator('.posts a').first().evaluate((link) => link === document.activeElement))) await page.keyboard.press('Tab');
  expect(await page.locator('.posts a').first().evaluate((link) => getComputedStyle(link, '::after').outlineStyle)).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/posts\/.+/);
});

test('nothing moves for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('text is comfortable to read on a phone and on a wide screen', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/posts/first-post/');
    const text = await page.locator('.prose p').first().evaluate((p) => ({ size: parseFloat(getComputedStyle(p).fontSize), column: p.closest('.prose')!.getBoundingClientRect().width }));
    expect(text.size).toBeGreaterThanOrEqual(16);
    expect(text.column / text.size).toBeLessThanOrEqual(40);
  }
});
