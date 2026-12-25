export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export interface Item { icon: string; title: string; tags: string[]; date: string; draft: boolean; current: boolean; open(): void }

const make = (tag: string, className: string, textContent = '') => Object.assign(document.createElement(tag), { className, textContent });

/** Draws the same items in a page list and in the sidebar. */
export function drawItems(list: HTMLElement, side: HTMLElement, items: Item[]) {
  const button = (item: Item) => {
    const b = make('button', 'open') as HTMLButtonElement;
    b.type = 'button';
    b.append(make('span', 'emoji', item.icon), make('span', 'name', item.title));
    b.firstElementChild!.setAttribute('aria-hidden', 'true');
    b.addEventListener('click', item.open);
    return b;
  };
  list.replaceChildren(...items.map((item) => {
    const li = document.createElement('li');
    const info = make('span', 'info');
    info.append(make('span', `tag ${item.draft ? '' : 'live'}`, item.draft ? 'Draft' : 'Published'), ...item.tags.map((t) => make('span', 'tag', t)), make('span', 'muted', item.date));
    li.append(button(item), info);
    return li;
  }));
  side.replaceChildren(...items.map((item) => {
    const li = document.createElement('li');
    const b = button(item);
    if (item.current) b.setAttribute('aria-current', 'page');
    if (item.draft) b.append(make('span', 'muted', 'Draft'));
    li.append(b);
    return li;
  }));
}
