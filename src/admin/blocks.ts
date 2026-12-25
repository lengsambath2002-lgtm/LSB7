// The writing area: every paragraph, picture or list is a block. Posts are still stored as Markdown.
import { CrepeBuilder } from '@milkdown/crepe/builder';
import { blockEdit } from '@milkdown/crepe/feature/block-edit';
import { codeMirror } from '@milkdown/crepe/feature/code-mirror';
import { cursor } from '@milkdown/crepe/feature/cursor';
import { imageBlock } from '@milkdown/crepe/feature/image-block';
import { linkTooltip } from '@milkdown/crepe/feature/link-tooltip';
import { listItem } from '@milkdown/crepe/feature/list-item';
import { placeholder } from '@milkdown/crepe/feature/placeholder';
import { table } from '@milkdown/crepe/feature/table';
import { toolbar } from '@milkdown/crepe/feature/toolbar';
import { editorViewCtx } from '@milkdown/kit/core';
import { uploadConfig } from '@milkdown/kit/plugin/upload';
import { Selection } from '@milkdown/kit/prose/state';
import { languages } from '@codemirror/language-data';
import { oneDark } from '@codemirror/theme-one-dark';
import { isPicture } from './images';

interface Options {
  markdown: string;
  label: string;
  onChange(): void;
  /** Stores a picture and returns its address. */
  upload(file: File): Promise<string>;
}
export type Blocks = Awaited<ReturnType<typeof openBlocks>>;

export async function openBlocks(root: HTMLElement, { markdown, label, onChange, upload }: Options) {
  const editor = new CrepeBuilder({
    root,
    defaultValue: markdown,
    // Text you don't touch is saved exactly as it was.
    preserveSource: true,
    ariaLabel: label,
    locale: {
      'placeholder.text': 'Write something, or type / for pictures, headings and lists',
      'block.heading2': 'Big heading', 'block.heading3': 'Small heading',
      'block.image': 'Picture', 'image.uploadFile': 'Choose a picture', 'image.pasteLink': 'or paste a link to one',
      'image.caption': 'Write a caption',
      'slashMenu.textGroup': 'Text', 'slashMenu.listGroup': 'Lists', 'slashMenu.advancedGroup': 'More',
      'slashMenu.bulletList': 'Bulleted list', 'slashMenu.orderedList': 'Numbered list', 'slashMenu.taskList': 'To-do list',
    },
  });
  editor
    .addFeature(cursor)
    .addFeature(listItem)
    .addFeature(linkTooltip)
    .addFeature(imageBlock, { onUpload: upload, resizable: false, blockCaptionIcon: '<span>Caption</span>' })
    // The page title is the only first-level heading.
    .addFeature(blockEdit, { textGroup: { h1: null, h4: null, h5: null, h6: null } as never })
    .addFeature(placeholder, { mode: 'block' })
    .addFeature(toolbar)
    .addFeature(codeMirror, { languages, theme: matchMedia('(prefers-color-scheme: dark)').matches ? oneDark : [] })
    .addFeature(table);
  editor.editor.config((ctx) => {
    ctx.update(uploadConfig.key, (old) => ({
      ...old,
      // A picture that fails is left out, and the others still arrive.
      uploader: async (files, schema) => {
        const added = await Promise.all([...files].filter(isPicture).map((file) =>
          upload(file).then((src) => schema.nodes['image-block'].create({ src }), () => null)));
        return added.filter((node) => node !== null);
      },
    }));
  });
  editor.on((api) => api.markdownUpdated(onChange));
  await editor.create();

  return {
    get: () => editor.getMarkdown(),
    destroy: () => editor.destroy(),
    focus: () => editor.editor.action((ctx) => ctx.get(editorViewCtx).focus()),
    /** Puts a picture below the block the cursor is in, or in its place if that block is empty. */
    addPicture: (src: string) => editor.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state } = view;
      const { $to } = state.selection;
      const node = state.schema.nodes['image-block'].create({ src });
      const block = $to.depth ? $to.node(1) : null;
      const end = $to.depth ? $to.after(1) : $to.pos;
      const empty = block?.type.name === 'paragraph' && !block.content.size;
      const start = empty ? $to.before(1) : end;
      const tr = state.tr.replaceWith(start, end, node);
      // Leaves the cursor after the picture, so the next one lands below it.
      const after = start + node.nodeSize;
      if (!tr.doc.resolve(after).nodeAfter) tr.insert(after, state.schema.nodes.paragraph.create());
      view.dispatch(tr.setSelection(Selection.near(tr.doc.resolve(after))).scrollIntoView());
    }),
  };
}
