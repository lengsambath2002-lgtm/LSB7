import { createClient } from '@supabase/supabase-js';
import { langs, type Category, type Lang } from '../site';
import { isPicture, uploadImage } from './images';
import { projectEditor } from './projects';

interface Row { id: string; lang: Lang; slug: string; title: string; description: string; body: string; category: Category; date: string; draft: boolean }
interface Text { id?: string; title: string; description: string; body: string }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const { url, key } = document.body.dataset;
const login = $<HTMLFormElement>('login');
const editor = $<HTMLFormElement>('editor');
const body = $<HTMLTextAreaElement>('body');
const field = (name: string) => editor.elements.namedItem(name) as HTMLInputElement;

const say = (text = '', error = false) => {
  $('message').textContent = text;
  $('message').classList.toggle('error', error);
  if (text) $('message').scrollIntoView({ block: 'nearest' });
};
const sections = ['login', 'list', 'editor', 'projects', 'project'] as const;
const show = (id: (typeof sections)[number]) => {
  for (const s of sections) $(s).hidden = s !== id;
  $('kinds').hidden = id !== 'list' && id !== 'projects';
  $('show-posts').setAttribute('aria-pressed', String(id === 'list'));
  $('show-projects').setAttribute('aria-pressed', String(id === 'projects'));
  $('sign-out').hidden = id === 'login';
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
    await openList();
  }
  login.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(login);
    run('Signing in…', async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: String(data.get('email')), password: String(data.get('password')) });
      if (error) throw new Error(error.code === 'invalid_credentials' ? 'The email or password is wrong.' : `Couldn’t sign in: ${error.message}`);
      login.reset();
      say();
      await enter();
    });
  });
  $('sign-out').addEventListener('click', () => leave() && run('Signing out…', async () => {
    await supabase.auth.signOut({ scope: 'local' });
    rows = [];
    unsaved.yes = false;
    $('posts').replaceChildren();
    projects.clear();
    show('login');
    say();
  }));

  // ---- List ----
  async function openList(message = '') {
    const { data, error } = await supabase.from('posts').select('*').order('date', { ascending: false }).order('slug');
    check(error);
    rows = (data ?? []) as Row[];
    const items = [...new Set(rows.map((r) => r.slug))].map((slug) => {
      const group = rows.filter((r) => r.slug === slug);
      const main = group.find((r) => r.lang === 'en') ?? group[0];
      const li = document.createElement('li');
      const date = Object.assign(document.createElement('span'), { className: 'muted', textContent: main.date });
      const open = Object.assign(document.createElement('button'), { type: 'button', textContent: main.title || slug });
      open.addEventListener('click', () => openEditor(slug));
      const state = group.every((r) => r.draft) ? 'Draft' : group.some((r) => r.draft) ? 'Partly published' : 'Published';
      const info = Object.assign(document.createElement('span'), { className: 'muted', textContent: `${state}, ${group.map((r) => r.lang.toUpperCase()).sort().join(' + ')}` });
      const cell = document.createElement('div');
      cell.append(open);
      li.append(date, cell, info);
      return li;
    });
    $('posts').replaceChildren(...items);
    unsaved.yes = false;
    show('list');
    say(message || (items.length ? '' : 'No posts yet. Choose New post to write one.'));
  }

  // ---- Editor ----
  function openEditor(slug?: string) {
    const group = rows.filter((r) => slug !== undefined && r.slug === slug);
    texts = { en: blank(), ko: blank() };
    for (const { id, lang, title, description, body } of group) texts[lang] = { id, title, description, body };
    const first = group[0];
    field('category').value = first?.category ?? 'life';
    field('date').value = first?.date ?? today();
    field('slug').value = first?.slug ?? '';
    wasPublished = group.some((r) => !r.draft);
    $('heading').textContent = first ? 'Edit post' : 'New post';
    $('publish').textContent = wasPublished ? 'Update post' : 'Publish';
    $('draft').textContent = wasPublished ? 'Unpublish' : 'Save as draft';
    $('delete').hidden = !first;
    $('delete').textContent = 'Delete';
    unsaved.yes = false;
    say();
    show('editor');
    setLang(group.some((r) => r.lang === 'en') || !first ? 'en' : 'ko');
  }
  function setLang(next: Lang) {
    lang = next;
    for (const b of editor.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    for (const name of ['title', 'description', 'body'] as const) {
      field(name).value = texts[lang][name];
      field(name).lang = lang;
    }
    const row = rows.find((r) => r.id === texts[lang].id);
    const view = $<HTMLAnchorElement>('view');
    view.hidden = !row || row.draft;
    if (row) view.href = `${lang === 'en' ? '' : '/ko'}/posts/${row.slug}/`;
    setPreview(false);
  }
  const keep = () => { for (const name of ['title', 'description', 'body'] as const) texts[lang][name] = field(name).value; };
  editor.addEventListener('input', () => { keep(); unsaved.yes = true; });
  for (const b of editor.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang as Lang));

  /** Asks for a second click before unsaved text is dropped. */
  let warned = 0;
  function leave() {
    if (!unsaved.yes || Date.now() - warned < 6000) return true;
    warned = Date.now();
    say('You have unsaved changes. Click again to leave without saving.', true);
    return false;
  }
  $('new').addEventListener('click', () => openEditor());
  $('back').addEventListener('click', () => leave() && run('Loading…', () => openList()));
  addEventListener('beforeunload', (event) => { if (unsaved.yes) event.preventDefault(); });

  function setPreview(on: boolean) {
    $('preview').hidden = !on;
    body.hidden = on;
    $('toggle').textContent = on ? 'Write' : 'Preview';
    $('toggle').setAttribute('aria-pressed', String(on));
  }
  $('toggle').addEventListener('click', () => {
    if (!body.hidden) {
      run('Loading preview…', async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch('/admin/preview.json', { method: 'POST', headers: { authorization: `Bearer ${session?.access_token}`, 'content-type': 'text/plain' }, body: body.value });
        if (!res.ok) throw new Error('The preview couldn’t load. Your text is still here.');
        $('preview').innerHTML = (await res.json()).html;
        setPreview(true);
        say();
      });
    } else setPreview(false);
  });

  // ---- Images ----
  function insert(text: string, select: string) {
    const before = body.value.slice(0, body.selectionStart).trimEnd();
    const after = body.value.slice(body.selectionEnd).trimStart();
    const start = before ? `${before}\n\n` : '';
    body.value = `${start}${text}\n\n${after}`;
    const at = start.length + text.indexOf(select);
    body.focus();
    body.setSelectionRange(at, at + select.length);
    keep();
    unsaved.yes = true;
  }
  function upload(files: File[]) {
    const pictures = files.filter(isPicture);
    if (!pictures.length) return;
    run('Uploading…', async () => {
      setPreview(false);
      for (const [i, file] of pictures.entries()) {
        if (pictures.length > 1) say(`Uploading ${i + 1} of ${pictures.length}…`);
        const { src } = await uploadImage(supabase, file);
        const describe = lang === 'ko' ? '사진 설명' : 'Describe this picture';
        insert(`![${describe}](${src})`, describe);
        const end = body.value.indexOf(src) + src.length + 1;
        if (i < pictures.length - 1) body.setSelectionRange(end, end);
      }
      say('Image added. Type a short description over the selected words.');
    });
  }
  const picker = $<HTMLInputElement>('file');
  $('pick').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => { upload([...(picker.files ?? [])]); picker.value = ''; });
  body.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData?.files ?? [])];
    if (files.length) { event.preventDefault(); upload(files); }
  });
  body.addEventListener('dragover', (event) => { if (event.dataTransfer?.types.includes('Files')) { event.preventDefault(); body.classList.add('drop'); } });
  body.addEventListener('dragleave', () => body.classList.remove('drop'));
  body.addEventListener('drop', (event) => {
    body.classList.remove('drop');
    const files = [...(event.dataTransfer?.files ?? [])];
    if (files.length) { event.preventDefault(); upload(files); }
  });

  // ---- Save and delete ----
  editor.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = (event.submitter as HTMLButtonElement | null)?.value === 'draft';
    run(draft ? 'Saving…' : 'Publishing…', async () => {
      keep();
      const written = langs.filter((l) => hasText(texts[l]));
      if (!written.length) throw new Error('Write a title and some text first.');
      const untitled = written.find((l) => !texts[l].title.trim());
      if (untitled) { setLang(untitled); throw new Error(`Add a title to the ${untitled === 'en' ? 'English' : 'Korean'} version.`); }

      const slug = tidy(field('slug').value) || tidy(texts.en.title) || `post-${today()}`;
      field('slug').value = slug;
      const ids = langs.map((l) => texts[l].id);
      const taken = rows.some((r) => r.slug === slug && !ids.includes(r.id));
      if (taken) throw new Error('Something else already uses this web address. Please choose a different one.');

      const shared = { slug, category: field('category').value, date: field('date').value, draft };
      for (const l of written) {
        const { id, title, description, body } = texts[l];
        const row = { ...shared, lang: l, title: title.trim(), description: description.trim(), body };
        const { data, error } = id
          ? await supabase.from('posts').update(row).eq('id', id).select('id')
          : await supabase.from('posts').insert(row).select('id');
        check(error);
        if (!data?.length) throw new Error('This post no longer exists. Copy your text, then go back to All posts.');
        texts[l].id = data[0].id;
      }
      // A language that was cleared completely is removed.
      for (const l of langs) {
        const { id } = texts[l];
        if (id && !hasText(texts[l])) check((await supabase.from('posts').delete().eq('id', id)).error);
      }
      await openList(draft ? 'Saved as a draft. Visitors can’t see it.' : 'Published. It’s on your blog now.');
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

  const projects = projectEditor({ supabase, unsaved, run, say, show, check, tidy, leave });
  $('show-posts').addEventListener('click', () => run('Loading…', () => openList()));
  $('show-projects').addEventListener('click', () => run('Loading…', () => projects.openList()));

  offerGoogle();
  run('Loading…', async () => {
    const reason = returnedError();
    say();
    await enter();
    if (reason) throw new Error(`Google sign-in didn’t work: ${reason}`);
  });
}
