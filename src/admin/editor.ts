import { createClient } from '@supabase/supabase-js';
import { langs, type Category, type Lang } from '../site';
import type { Blocks } from './blocks';
import { $, drawItems } from './dom';
import { isPicture, uploadImage } from './images';
import { projectEditor } from './projects';

interface Row { id: string; lang: Lang; slug: string; title: string; description: string; body: string; category: Category; date: string; draft: boolean }
interface Text { id?: string; title: string; description: string; body: string }

const { url, key } = document.body.dataset;
const login = $<HTMLFormElement>('login');
const editor = $<HTMLFormElement>('editor');
const field = (name: string) => editor.elements.namedItem(name) as HTMLInputElement;

let hush = 0;
/** Shows a short message at the bottom. Good news goes away by itself; problems stay. */
const say = (text = '', error = false) => {
  clearTimeout(hush);
  $('message').textContent = text;
  $('message').classList.toggle('error', error);
  if (text && !error && !text.endsWith('…')) hush = window.setTimeout(() => say(), 6000);
};
const sections = ['login', 'list', 'editor', 'projects', 'project'] as const;
const show = (id: (typeof sections)[number]) => {
  for (const s of sections) $(s).hidden = s !== id;
  $('side').hidden = id === 'login';
  document.body.classList.remove('side-open');
  for (const [button, page] of [['show-posts', 'list'], ['show-projects', 'projects']] as const) {
    if (id === page) $(button).setAttribute('aria-current', 'page'); else $(button).removeAttribute('aria-current');
  }
};

if (!url || !key) {
  say('The editor needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to be set.', true);
} else {
  start(url, key);
}

function start(url: string, key: string) {
  const supabase = createClient(url, key, { auth: { flowType: 'pkce' } });
  let rows: Row[] = [];
  let texts: Record<Lang, Text>;
  let lang: Lang = 'en';
  let wasPublished = false;
  let slugOpen: string | undefined;
  let blocks: Blocks | undefined;
  let uploads = 0;
  const unsaved = { yes: false };
  let busy = false;

  const blank = (): Text => ({ title: '', description: '', body: '' });
  const hasText = (t: Text) => !!(t.title.trim() || t.description.trim() || t.body.trim());
  const tidy = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  const today = () => new Date().toLocaleDateString('en-CA');

  /** Runs one action at a time and shows any failure in plain words. */
  async function run(working: string, action: () => Promise<void>) {
    if (busy) return;
    busy = true;
    const buttons = [...document.querySelectorAll('button')].filter((b) => !b.disabled);
    buttons.forEach((b) => (b.disabled = true));
    say(working);
    try {
      await action();
    } catch (error) {
      console.error(error);
      say(error instanceof Error ? error.message : 'Something went wrong. Please try again.', true);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      busy = false;
    }
  }
  const check = (error: { message: string; code?: string } | null) => {
    if (!error) return;
    if (error.code === '23505') throw new Error('Something else already uses this web address. Please choose a different one.');
    if (error.code === '42501') throw new Error('Supabase refused the change. Sign out, sign in again and retry.');
    throw new Error(`That didn’t work: ${error.message}`);
  };

  // ---- Sign in ----
  /** The Google button shows only once Google is switched on in Supabase. */
  async function offerGoogle() {
    const settings = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } }).then((res) => res.json()).catch(() => null);
    $('google-box').hidden = !settings?.external?.google;
  }
  $('google').addEventListener('click', () => run('Opening Google…', async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/admin/`, queryParams: { prompt: 'select_account' } },
    });
    if (error) throw new Error(`Couldn’t open Google: ${error.message}`);
  }));
  /** Google sends people back here with the reason when signing in fails. */
  function returnedError() {
    const params = new URLSearchParams(location.search || location.hash.slice(1));
    const reason = params.get('error_description') ?? params.get('error');
    if (reason) history.replaceState(null, '', location.pathname);
    return reason;
  }
  async function enter() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { show('login'); return; }
    const { data: owner, error } = await supabase.rpc('is_owner');
    check(error);
    if (owner !== true) {
      await supabase.auth.signOut({ scope: 'local' });
      show('login');
      throw new Error('This account can’t edit the blog.');
    }
    await Promise.all([load(), projects.load()]);
    show('list');
    say(rows.length ? '' : 'No posts yet. Choose New post to write one.');
  }
  /** Supabase knows accounts by email, so a user ID is stored as the first part of an address nobody can write to. */
  const accountEmail = (userId: string) => `${userId.trim().toLowerCase()}@lsb7.vercel.app`;
  login.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(login);
    run('Signing in…', async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: accountEmail(String(data.get('userid'))), password: String(data.get('password')) });
      if (error) throw new Error(['invalid_credentials', 'validation_failed'].includes(error.code ?? '') ? 'The user ID or password is wrong.' : `Couldn’t sign in: ${error.message}`);
      login.reset();
      say();
      await enter();
    });
  });
  $('sign-out').addEventListener('click', () => leave() && run('Signing out…', async () => {
    await supabase.auth.signOut({ scope: 'local' });
    rows = [];
    unsaved.yes = false;
    drawItems($('posts'), $('side-posts'), []);
    setBody('');
    projects.clear();
    show('login');
    say();
  }));

  // ---- List ----
  async function load() {
    const { data, error } = await supabase.from('posts').select('*').order('date', { ascending: false }).order('slug');
    check(error);
    rows = (data ?? []) as Row[];
    draw();
  }
  function draw() {
    drawItems($('posts'), $('side-posts'), [...new Set(rows.map((r) => r.slug))].map((slug) => {
      const group = rows.filter((r) => r.slug === slug);
      const main = group.find((r) => r.lang === 'en') ?? group[0];
      return {
        title: main.title || slug, date: main.date,
        tags: group.map((r) => r.lang.toUpperCase()).sort(),
        draft: group.every((r) => r.draft), current: slug === slugOpen,
        open: () => { if (leave()) openEditor(slug); },
      };
    }));
  }
  async function openList(message = '') {
    slugOpen = undefined;
    await load();
    projects.close();
    unsaved.yes = false;
    show('list');
    say(message || (rows.length ? '' : 'No posts yet. Choose New post to write one.'));
  }

  // ---- Editor ----
  function openEditor(slug?: string) {
    const group = rows.filter((r) => slug !== undefined && r.slug === slug);
    const first = group[0];
    field('category').value = first?.category ?? 'life';
    field('date').value = first?.date ?? today();
    projects.close();
    unsaved.yes = false;
    say();
    refresh(slug);
    show('editor');
    setLang(group.some((r) => r.lang === 'en') || !first ? 'en' : 'ko');
    scrollTo(0, 0);
    if (!first) field('title').focus();
  }
  /** Brings the buttons and links in line with what is stored. */
  function refresh(slug?: string) {
    slugOpen = slug;
    const group = rows.filter((r) => slug !== undefined && r.slug === slug);
    texts = { en: blank(), ko: blank() };
    for (const { id, lang, title, description, body } of group) texts[lang] = { id, title, description, body: body.replace(oldNote, '![](') };
    wasPublished = group.some((r) => !r.draft);
    field('slug').value = slug ?? '';
    $('crumb').textContent = group.length ? (group.find((r) => r.lang === 'en') ?? group[0]).title : 'New post';
    $('state').textContent = !group.length ? '' : wasPublished ? 'Published' : 'Draft';
    $('publish').textContent = wasPublished ? 'Update' : 'Publish';
    $('draft').textContent = wasPublished ? 'Unpublish' : 'Save as draft';
    $('more').hidden = !group.length;
    $('delete').textContent = 'Delete';
    draw();
  }
  // Pictures from the first editor carry these words instead of a real description.
  const oldNote = new RegExp(`!\\[(?:Describe this picture|사진 설명)\\]\\((?=${url.replace(/[.]/g, '\\.')}/storage/)`, 'g');

  function showView() {
    const row = rows.find((r) => r.id === texts[lang].id);
    const view = $<HTMLAnchorElement>('view');
    view.hidden = !row || row.draft;
    if (row) view.href = `${lang === 'en' ? '' : '/ko'}/posts/${row.slug}/`;
  }
  function setLang(next: Lang) {
    lang = next;
    for (const b of editor.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    for (const name of ['title', 'description'] as const) {
      field(name).value = texts[lang][name];
      field(name).lang = lang;
    }
    $('body').lang = lang;
    showView();
    setBody(texts[lang].body);
  }
  /** Each text gets a fresh writing area, so Undo never brings back words from another one. */
  let turn = 0;
  async function setBody(markdown: string) {
    const mine = ++turn;
    const old = blocks;
    blocks = undefined;
    $('body').replaceChildren();
    try {
      await old?.destroy();
      if ($('side').hidden) return;
      const { openBlocks } = await import('./blocks');
      if (mine !== turn) return;
      const root = document.createElement('div');
      $('body').replaceChildren(root);
      const opened: Blocks = await openBlocks(root, {
        markdown, label: 'Post', upload,
        onChange: () => { if (mine === turn && blocks && blocks.get() !== texts[lang].body) { keep(); unsaved.yes = true; } },
      });
      if (mine === turn) blocks = opened; else await opened.destroy();
    } catch (error) {
      console.error(error);
      if (mine === turn) say('The writing area didn’t open. Reload the page and try again.', true);
    }
  }
  const keep = () => {
    for (const name of ['title', 'description'] as const) texts[lang][name] = field(name).value;
    if (blocks) texts[lang].body = blocks.get();
  };
  /** A caption is stored a moment after typing. This stores it now, before the text is read for good. */
  const finish = () => {
    const box = document.activeElement;
    if (box?.matches('.caption-input')) box.dispatchEvent(new Event('blur'));
    keep();
  };
  editor.addEventListener('input', () => { keep(); unsaved.yes = true; });
  field('title').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); blocks?.focus(); }
  });
  for (const b of editor.querySelectorAll<HTMLButtonElement>('[data-lang]')) {
    b.addEventListener('click', () => { if (b.dataset.lang !== lang) { finish(); setLang(b.dataset.lang as Lang); } });
  }

  /** Asks for a second click before unsaved text is dropped. */
  let warned = 0;
  function leave() {
    if (!unsaved.yes || Date.now() - warned < 6000) return true;
    warned = Date.now();
    say('You have unsaved changes. Click again to leave without saving.', true);
    return false;
  }
  for (const id of ['new', 'side-new']) $(id).addEventListener('click', () => { if (leave()) openEditor(); });
  $('back').addEventListener('click', () => leave() && run('Loading…', () => openList()));
  addEventListener('beforeunload', (event) => { if (unsaved.yes) event.preventDefault(); });

  // ---- Images ----
  async function upload(file: File) {
    uploads++;
    say('Uploading picture…');
    try {
      const { src } = await uploadImage(supabase, file);
      if (uploads === 1) say('Picture added. Point at it to write a caption.');
      return src;
    } catch (error) {
      say((error as Error).message, true);
      throw error;
    } finally {
      uploads--;
    }
  }
  const picker = $<HTMLInputElement>('file');
  $('pick').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const files = [...(picker.files ?? [])].filter(isPicture);
    picker.value = '';
    const into = blocks;
    for (const file of files) {
      const src = await upload(file).catch(() => undefined);
      if (src && into && into === blocks) into.addPicture(src);
    }
  });

  // ---- Save and delete ----
  // Only the buttons save. In Chrome, Enter in a date field would press the first one: Unpublish.
  for (const form of [editor, $('project')]) form.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
  });
  editor.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = (event.submitter as HTMLButtonElement | null)?.value === 'draft';
    run(draft ? 'Saving…' : 'Publishing…', async () => {
      if (uploads) throw new Error('A picture is still uploading. Try again in a moment.');
      finish();
      const written = langs.filter((l) => hasText(texts[l]));
      if (!written.length) throw new Error('Write a title and some text first.');
      const untitled = written.find((l) => !texts[l].title.trim());
      if (untitled) { setLang(untitled); throw new Error(`Add a title to the ${untitled === 'en' ? 'English' : 'Korean'} version.`); }

      const ids = langs.map((l) => texts[l].id);
      const taken = (slug: string) => rows.some((r) => r.slug === slug && !ids.includes(r.id));
      let slug = tidy(field('slug').value);
      if (!slug) {
        // An address made here gets a number when another post already has it.
        const base = tidy(texts.en.title) || `post-${today()}`;
        slug = base;
        for (let n = 2; taken(slug); n++) slug = `${base}-${n}`;
      }
      field('slug').value = slug;
      if (taken(slug)) throw new Error('Something else already uses this web address. Please choose a different one.');

      // Anything typed while this is saving counts as a new change.
      unsaved.yes = false;
      const shared = { slug, category: field('category').value, date: field('date').value, draft };
      try {
        for (const l of written) {
          const { id, title, description, body } = texts[l];
          const row = { ...shared, lang: l, title: title.trim(), description: description.trim(), body };
          const { data, error } = id
            ? await supabase.from('posts').update(row).eq('id', id).select('id')
            : await supabase.from('posts').insert(row).select('id');
          check(error);
          if (!data?.length) throw new Error('This post no longer exists. Copy your text, then go back to Posts.');
          texts[l].id = data[0].id;
        }
        // A language that was cleared completely is removed.
        for (const l of langs) {
          const { id } = texts[l];
          if (id && !hasText(texts[l])) check((await supabase.from('posts').delete().eq('id', id)).error);
        }
      } catch (error) {
        unsaved.yes = true;
        throw error;
      }
      await load();
      const typed = { ...texts[lang] };
      refresh(slug);
      // The page stays open with the cursor where it was.
      Object.assign(texts[lang], { title: typed.title, description: typed.description, body: typed.body });
      showView();
      say(draft ? 'Saved as a draft. Visitors can’t see it.' : 'Published. It’s on your blog now.');
    });
  });
  $('delete').addEventListener('click', () => {
    if ($('delete').textContent === 'Delete') {
      $('delete').textContent = 'Delete forever?';
      setTimeout(() => ($('delete').textContent = 'Delete'), 6000);
      return;
    }
    run('Deleting…', async () => {
      const ids = langs.map((l) => texts[l].id).filter((id) => id !== undefined);
      check((await supabase.from('posts').delete().in('id', ids)).error);
      await openList('Post deleted.');
    });
  });

  const projects = projectEditor({ supabase, unsaved, run, say, show, check, tidy, leave, closePost: () => closePost() });
  $('show-posts').addEventListener('click', () => leave() && run('Loading…', () => openList()));
  $('show-projects').addEventListener('click', () => leave() && run('Loading…', async () => { closePost(); await projects.openList(); }));
  function closePost() { slugOpen = undefined; draw(); }
  for (const b of document.querySelectorAll('.side-toggle')) b.addEventListener('click', () => document.body.classList.toggle('side-open'));
  $('shade').addEventListener('click', () => document.body.classList.remove('side-open'));
  // The ⋯ menus close when you click somewhere else.
  addEventListener('click', (event) => {
    for (const menu of document.querySelectorAll<HTMLDetailsElement>('.menu[open]')) if (!menu.contains(event.target as Node)) menu.open = false;
  });

  offerGoogle();
  run('Loading…', async () => {
    const reason = returnedError();
    say();
    await enter();
    if (reason) throw new Error(`Google sign-in didn’t work: ${reason}`);
  });
}
