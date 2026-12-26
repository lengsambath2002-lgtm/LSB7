import type { SupabaseClient } from '@supabase/supabase-js';
import type { Project, ProjectImage, ProjectText } from '../projects';
import { langs, type Lang } from '../site';
import { $, drawItems } from './dom';
import { isPicture, uploadImage } from './images';

interface Row extends Project { id: string; position: number; draft: boolean }
interface Tools {
  supabase: SupabaseClient;
  /** True while there is text that has not been saved. */
  unsaved: { yes: boolean };
  run(working: string, action: () => Promise<void>): Promise<void>;
  say(text?: string, error?: boolean): void;
  show(id: 'projects' | 'project'): void;
  check(error: { message: string; code?: string } | null): void;
  tidy(text: string): string;
  leave(): boolean;
  /** Marks that no post is open any more. */
  closePost(): void;
}

const textFields = ['title', 'summary', 'client', 'problem', 'work', 'result', 'quote', 'quote_by'] as const;

export function projectEditor({ supabase, unsaved, run, say, show, check, tidy, leave, closePost }: Tools) {
  const form = $<HTMLFormElement>('project');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  let rows: Row[] = [];
  let id: string | undefined;
  let texts: Record<Lang, ProjectText> = { en: {}, ko: {} };
  let images: ProjectImage[] = [];
  let lang: Lang = 'en';

  async function load() {
    const { data, error } = await supabase.from('projects').select('*').order('position').order('created_at', { ascending: false });
    check(error);
    rows = (data ?? []) as Row[];
    draw();
  }
  function draw() {
    drawItems($('project-list'), $('side-projects'), rows.map((r) => ({
      title: r.en.title || r.ko.title || r.slug, date: r.year,
      tags: langs.filter((l) => r[l].title).map((l) => l.toUpperCase()),
      draft: r.draft, current: r.id === id,
      open: () => { if (leave()) openEditor(r); },
    })));
  }
  function close() { id = undefined; draw(); }
  async function openList(message = '') {
    id = undefined;
    await load();
    unsaved.yes = false;
    show('projects');
    say(message || (rows.length ? '' : 'No projects yet. Choose New project to add one.'));
  }

  function openEditor(row?: Row) {
    closePost();
    id = row?.id;
    draw();
    texts = { en: { ...row?.en }, ko: { ...row?.ko } };
    images = structuredClone(row?.images ?? []);
    for (const name of ['url', 'year', 'tech', 'slug'] as const) field(name).value = row?.[name] ?? '';
    if (!row) field('year').value = String(new Date().getFullYear());
    field('position').value = String(row?.position ?? 1);
    refresh(row);
    unsaved.yes = false;
    say();
    show('project');
    setLang(!row || row.en.title ? 'en' : 'ko');
    scrollTo(0, 0);
  }

  /** Brings the title bar and buttons in line with what is stored. */
  function refresh(row?: Row) {
    $('p-crumb').textContent = row ? row.en.title || row.ko.title || row.slug : 'New project';
    $('p-state').textContent = !row ? '' : row.draft ? 'Draft' : 'Published';
    $('p-publish').textContent = row && !row.draft ? 'Update' : 'Publish';
    $('p-draft').textContent = row && !row.draft ? 'Unpublish' : 'Save as draft';
    $('p-more').hidden = !row;
    $('p-delete').textContent = 'Delete';
  }

  function setLang(next: Lang) {
    lang = next;
    for (const b of form.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    for (const name of textFields) {
      field(name).value = texts[lang][name] ?? '';
      field(name).lang = lang;
    }
    drawImages();
  }

  function drawImages() {
    $('shots').replaceChildren(...images.map((image, i) => {
      const li = document.createElement('li');
      const img = Object.assign(document.createElement('img'), { src: image.src, alt: '' });
      const label = document.createElement('label');
      const alt = Object.assign(document.createElement('input'), { value: image.alt[lang] ?? '', lang });
      alt.addEventListener('input', () => { image.alt[lang] = alt.value; });
      label.append(i ? 'What this picture shows' : 'Main picture: what it shows', alt);
      const bar = Object.assign(document.createElement('div'), { className: 'bar' });
      const button = (text: string, action: () => void) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'plain', textContent: text });
        b.addEventListener('click', () => { action(); unsaved.yes = true; drawImages(); });
        bar.append(b);
      };
      if (i) button('Make main picture', () => { images.unshift(...images.splice(i, 1)); });
      button('Remove', () => { images.splice(i, 1); });
      const cell = Object.assign(document.createElement('div'), { className: 'stack tight' });
      cell.append(label, bar);
      li.append(img, cell);
      return li;
    }));
  }

  /** Reads the form into the shape the database and the project page use. */
  function collect() {
    const clean = (t: ProjectText) => Object.fromEntries(textFields.map((n) => [n, t[n]?.trim() ?? '']).filter(([, v]) => v)) as ProjectText;
    let url = field('url').value.trim();
    if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
    if (url && !(URL.canParse(url) && /^https?:/i.test(url))) throw new Error('The website link doesn’t look right. It should look like https://example.com');
    return {
      en: clean(texts.en), ko: clean(texts.ko), images, url,
      year: field('year').value.trim(), tech: field('tech').value.trim(),
      position: Math.trunc(Number(field('position').value)) || 1,
    };
  }

  form.addEventListener('input', () => {
    for (const name of textFields) texts[lang][name] = field(name).value;
    unsaved.yes = true;
  });
  for (const b of form.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang as Lang));
  for (const button of ['p-new', 'side-p-new']) $(button).addEventListener('click', () => { if (leave()) openEditor(); });
  $('p-back').addEventListener('click', () => leave() && run('Loading…', () => openList()));

  const picker = $<HTMLInputElement>('p-file');
  $('p-pick').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    const files = [...(picker.files ?? [])].filter(isPicture);
    picker.value = '';
    if (!files.length) return;
    run('Uploading…', async () => {
      for (const [i, file] of files.entries()) {
        if (files.length > 1) say(`Uploading ${i + 1} of ${files.length}…`);
        images.push({ ...(await uploadImage(supabase, file)), alt: {} });
        unsaved.yes = true;
        drawImages();
      }
      say('Picture added. Write a few words about what it shows.');
    });
  });

  $('p-preview').addEventListener('click', () => {
    let project: ReturnType<typeof collect>;
    try { project = collect(); } catch (error) { say((error as Error).message, true); return; }
    // Opened right away, because browsers block new tabs that open after waiting.
    const name = 'project-preview';
    if (!window.open('', name)) { say('Your browser blocked the preview tab. Allow pop-ups for this site, then try again.', true); return; }
    run('Opening preview…', async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const post = Object.assign(document.createElement('form'), { method: 'post', action: '/admin/project-preview/', target: name });
      for (const [key, value] of Object.entries({ token: session?.access_token ?? '', lang, project: JSON.stringify(project) })) {
        post.append(Object.assign(document.createElement('input'), { type: 'hidden', name: key, value }));
      }
      document.body.append(post);
      post.submit();
      post.remove();
      say('The preview opened in a new tab. Nothing is saved yet.');
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = (event.submitter as HTMLButtonElement | null)?.value === 'draft';
    run(draft ? 'Saving…' : 'Publishing…', async () => {
      const project = collect();
      if (!project.en.title && !project.ko.title) throw new Error('Write a project name first.');
      const untitled = langs.find((l) => !project[l].title && Object.keys(project[l]).length);
      if (untitled) { setLang(untitled); throw new Error(`Add a project name to the ${untitled === 'en' ? 'English' : 'Korean'} version.`); }
      const slug = tidy(field('slug').value) || tidy(project.en.title ?? '') || `project-${Date.now().toString(36)}`;
      field('slug').value = slug;
      field('url').value = project.url;
      field('position').value = String(project.position);
      const row = { ...project, slug, draft };
      // Anything typed while this is saving stays in the form and counts as a new change.
      unsaved.yes = false;
      try {
        const { data, error } = id
          ? await supabase.from('projects').update(row).eq('id', id).select('id')
          : await supabase.from('projects').insert(row).select('id');
        check(error);
        if (!data?.length) throw new Error('This project no longer exists. Copy your text, then go back to Projects.');
        id = data[0].id;
      } catch (error) {
        unsaved.yes = true;
        throw error;
      }
      await load();
      refresh(rows.find((r) => r.id === id));
      say(draft ? 'Saved as a draft. Visitors can’t see it.' : 'Published. It’s on your blog now.');
    });
  });

  $('p-delete').addEventListener('click', () => {
    if ($('p-delete').textContent === 'Delete') {
      $('p-delete').textContent = 'Delete forever?';
      setTimeout(() => ($('p-delete').textContent = 'Delete'), 6000);
      return;
    }
    run('Deleting…', async () => {
      check((await supabase.from('projects').delete().eq('id', id)).error);
      await openList('Project deleted.');
    });
  });

  return { load, openList, close, clear: () => { rows = []; close(); } };
}
