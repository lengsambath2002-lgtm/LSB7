import { expect, test as base, type Page } from '@playwright/test';
import { posts, projects, select } from './data.mjs';

type Row = Record<string, any>;
interface Database { /** Whether the signed-in account may edit. */ owner: boolean; posts: Row[]; projects: Row[]; writes: { method: string; row: Row }[]; /** Holds saves back until `release` is called. */ hold(): () => void }

/** Every test gets its own database inside the browser, so tests can run side by side. */
const test = base.extend<{ db: Database }>({
  db: async ({ page }, use) => {
    let gate: Promise<void> | undefined;
    const db: Database = {
      owner: true, posts: structuredClone(posts), projects: structuredClone(projects), writes: [],
      hold() { let release = () => {}; gate = new Promise((done) => { release = done; }); return () => { gate = undefined; release(); }; },
    };
    await page.route('http://127.0.0.1:5998/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const reply = (body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*' } });
      if (request.method() === 'OPTIONS') return reply({});
      // Stands in for Google: it sends people straight back with a code, as Supabase does.
      if (url.pathname === '/auth/v1/authorize') {
        expect(url.searchParams.get('provider')).toBe('google');
        return route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${url.searchParams.get('redirect_to')}?code=test`)})</script>` });
      }
      if (url.pathname === '/auth/v1/token') return reply(session());
      if (url.pathname.startsWith('/auth/')) return reply({ external: {} });
      if (url.pathname.endsWith('/rpc/is_owner')) return reply(db.owner);
      const table = url.pathname.endsWith('/posts') ? db.posts : db.projects;
      if (request.method() === 'GET') return reply(select(table, url.searchParams));
      await gate;
      const row = request.postDataJSON();
      db.writes.push({ method: request.method(), row });
      if (request.method() === 'POST') { table.push({ id: `new-${table.length}`, ...row }); return reply([{ id: table.at(-1)!.id }], 201); }
      const found = select(table, url.searchParams)[0];
      Object.assign(found, row);
      return reply([{ id: found.id }]);
    });
    await use(db);
  },
});

function session() {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const expires_at = Math.floor(Date.now() / 1000) + 86400;
  return { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: 'u1', exp: expires_at })}.${part({})}`, refresh_token: 'test', token_type: 'bearer', expires_in: 86400, expires_at, user: { id: 'u1' } };
}

async function signIn(page: Page) {
  await page.goto('/admin/');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page.locator('#list')).toBeVisible();
}
const openPost = async (page: Page) => {
  await page.locator('#side-posts').getByRole('button', { name: 'First post' }).click();
  await expect(page.locator('#body .ProseMirror')).toBeVisible();
};
const openProject = (page: Page) => page.locator('#side-projects').getByRole('button', { name: 'Test project' }).click();

test.beforeEach(async ({ page, db: _ }) => signIn(page));

test('Google is the only way in, and other accounts are refused', async ({ page, db }) => {
  await page.locator('#sign-out').click();
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#login input')).toHaveCount(0);
  db.owner = false;
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page.locator('#message')).toHaveText('This account can’t edit the blog.');
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#list')).toBeHidden();
});

test('Enter in a field never saves or unpublishes', async ({ page, db }) => {
  await openPost(page);
  for (const name of ['slug', 'date']) await page.locator(`#editor [name=${name}]`).press('Enter');
  await openProject(page);
  for (const name of ['client', 'year', 'url', 'slug']) await page.locator(`#project [name=${name}]`).press('Enter');
  await page.waitForTimeout(500);
  expect(db.writes).toEqual([]);
  await expect(page.locator('#p-state')).toHaveText('Published');
});

test('the Unpublish and Publish buttons still work', async ({ page, db }) => {
  await openPost(page);
  await page.locator('#draft').click();
  await expect(page.locator('#state')).toHaveText('Draft');
  await page.locator('#publish').click();
  await expect(page.locator('#state')).toHaveText('Published');
  expect(db.posts.filter((p) => p.slug === 'first-post').every((p) => p.draft === false)).toBe(true);
});

test('text typed while a project is saving is kept', async ({ page, db }) => {
  await openProject(page);
  const summary = page.locator('#project [name=summary]');
  await summary.fill('before');
  const release = db.hold();
  await page.locator('#p-publish').click();
  await expect(page.locator('#message')).toHaveText('Publishing…');
  await summary.fill('typed while saving');
  release();
  await expect(page.locator('#message')).toContainText('Published.');
  await expect(summary).toHaveValue('typed while saving');
  expect(db.projects[0].en.summary).toBe('before');
  await page.locator('#p-publish').click();
  await expect.poll(() => db.projects[0].en.summary).toBe('typed while saving');
});

test('Korean-only posts written on one day get different addresses', async ({ page, db }) => {
  for (const title of ['하나', '둘', '셋']) {
    await page.locator('#side-new').click();
    await page.locator('#editor [data-lang=ko]').click();
    await page.locator('#editor [name=title]').fill(title);
    await page.locator('#publish').click();
    await expect(page.locator('#message')).toContainText('Published.');
  }
  const slugs = db.writes.map((w) => w.row.slug);
  expect(slugs[0]).toMatch(/^post-\d{4}-\d\d-\d\d$/);
  expect(slugs).toEqual([slugs[0], `${slugs[0]}-2`, `${slugs[0]}-3`]);
});

test('an address you type yourself is never changed, only refused if taken', async ({ page, db }) => {
  await page.locator('#side-new').click();
  await page.locator('#editor [name=title]').fill('Another');
  await page.locator('#editor [name=slug]').fill('first-post');
  await page.locator('#publish').click();
  await expect(page.locator('#message')).toContainText('already uses this web address');
  expect(db.writes).toEqual([]);
});
