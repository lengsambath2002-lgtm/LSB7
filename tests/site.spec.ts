import { expect, test } from '@playwright/test';

const pages = {
  '/': 'Leng Sambath', '/ko/': '렝 썸빳', '/about/': 'About me', '/ko/about/': '소개',
  '/posts/': 'Posts', '/category/tech/': 'Tech', '/posts/first-post/': 'First post', '/ko/posts/first-post/': '첫 번째 글',
  '/projects/': 'Projects', '/projects/test-project/': 'Test project',
};

for (const [path, heading] of Object.entries(pages)) {
  test(`${path} opens and fits a small phone`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(heading);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(problems).toEqual([]);
  });
}

for (const path of ['/nope/', '/posts/nope/', '/ko/posts/nope/', '/projects/nope/', '/posts/secret-draft/']) {
  test(`${path} says the page was not found`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
}

test('a row opens its post, and the language link opens the translation', async ({ page }) => {
  await page.goto('/posts/');
  // The whole row is covered by its link, so the click is aimed at the place, not at the text.
  await page.getByText('One sentence.').first().click({ force: true });
  await expect(page.locator('h1')).toHaveText(/First post|English only/);
  await page.goto('/posts/first-post/');
  await page.getByRole('link', { name: '한국어' }).click();
  await expect(page.locator('h1')).toHaveText('첫 번째 글');
});

test('the dot is the sun at noon in Takeo and hollow below the horizon at night', async ({ page }) => {
  const dot = () => page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const sun = box('.sun'), ground = box('.sky .ground'), sky = box('.sky');
    return { above: sun.y + sun.height / 2 < ground.y, across: (sun.x + sun.width / 2 - sky.x) / sky.width, night: document.querySelector('.horizon')!.hasAttribute('data-night') };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime('2026-01-05T05:00:00Z');
  await page.goto('/');
  await expect(page.locator('.horizon time')).toHaveText('12:00');
  await expect.poll(async () => (await dot()).above).toBe(true);
  expect((await dot()).across).toBeCloseTo(0.5, 1);
  expect((await dot()).night).toBe(false);
  await page.clock.setFixedTime('2026-01-05T14:00:00Z');
  await page.reload();
  await expect(page.locator('.horizon time')).toHaveText('21:00');
  await expect.poll(async () => (await dot()).above).toBe(false);
  expect((await dot()).night).toBe(true);
});

test('search engines get the name, a sitemap without drafts, and robots.txt', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Leng Sambath.*LSB7/);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data['@graph'].map((item: { name: string }) => item.name)).toEqual(['LSB7', 'Leng Sambath']);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/posts/first-post/');
  expect(sitemap).toContain('/ko/projects/test-project/');
  expect(sitemap).not.toContain('secret-draft');
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml');
});
