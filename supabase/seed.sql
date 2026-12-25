-- Optional sample posts.
insert into public.posts (lang, slug, title, description, category, date, draft, body) values
('en', 'welcome', 'Welcome to the blog', 'A sample first post. Edit it or delete it.', 'life', '2026-12-25', false, 'This is a sample post. To change it, open the `posts` table in the Supabase Table Editor and edit the row.

The Korean version is the row with the same `slug` and `lang` set to `ko`. When both rows exist, the language link at the top of the page moves between them. When only one exists, the link goes to the post list instead.
'),
('ko', 'welcome', '블로그를 시작합니다', '예시로 넣은 첫 글입니다. 고치거나 지워도 됩니다.', 'life', '2026-12-25', false, '예시 글입니다. Supabase Table Editor에서 `posts` 표를 열어 해당 행을 고치면 됩니다.

영어 글은 `slug`가 같고 `lang`이 `en`인 행입니다. 두 행이 모두 있으면 위쪽 언어 링크로 서로 오갈 수 있고, 하나만 있으면 글 목록으로 이동합니다.
'),
('en', 'writing-in-markdown', 'Writing in Markdown', 'Headings, code, quotes and tables, with the text you type to get them.', 'tech', '2026-12-24', false, 'Leave a blank line between paragraphs. Use `**two stars**` for **bold text** and `[text](https://astro.build)` for [a link](https://astro.build).

## Code

Put code between lines of three backticks, with the language name after the first three.

```ts
function greet(name: string) {
  // Colors are added automatically
  return `Hello, ${name}!`;
}
```

## Quotes and lists

> Start a line with `>` to make a quote.

- Start a line with a hyphen to make a list
- Add another line for another item

## Tables

| Category | Use it for |
| --- | --- |
| `life` | Everyday notes |
| `tech` | Code and tools |
| `photo` | Posts built around pictures |
'),
('ko', 'writing-in-markdown', '마크다운으로 글쓰기', '제목, 코드, 인용, 표를 쓰는 방법입니다.', 'tech', '2026-12-24', false, '문단 사이에는 빈 줄을 하나 넣습니다. `**별표 두 개**`는 **굵은 글씨**가 되고, `[글자](https://astro.build)`는 [링크](https://astro.build)가 됩니다.

## 코드

백틱 세 개로 된 줄 사이에 코드를 넣고, 첫 줄에 언어 이름을 적습니다.

```ts
function greet(name: string) {
  // 색은 자동으로 입혀집니다
  return `안녕하세요, ${name}!`;
}
```

## 인용과 목록

> 줄을 `>`로 시작하면 인용이 됩니다.

- 줄을 하이픈으로 시작하면 목록이 됩니다
- 항목마다 한 줄씩 적습니다

## 표

| 분류 | 쓰임 |
| --- | --- |
| `life` | 일상 기록 |
| `tech` | 코드와 도구 |
| `photo` | 사진 중심의 글 |
'),
('en', 'adding-photos', 'Adding photos to a post', 'Where to upload images and how to show them.', 'photo', '2026-12-23', false, 'Upload the image to the `images` bucket in Supabase Storage, copy its URL, and write it like this: `![What the photo shows](https://...)`

![Sample image of an evening sea](/images/sample-2.jpg)

Photos in posts are shown as uploaded, so make large files smaller first. About 1600 pixels wide is enough.
'),
('ko', 'adding-photos', '글에 사진 넣기', '이미지를 올리는 곳과 글에 넣는 방법입니다.', 'photo', '2026-12-23', false, 'Supabase Storage의 `images` 버킷에 이미지를 올리고 URL을 복사한 뒤 이렇게 적습니다. `![사진 설명](https://...)`

![저녁 바다 예시 이미지](/images/sample-2.jpg)

글에 넣은 사진은 올린 크기 그대로 보이므로, 큰 파일은 먼저 줄여 주세요. 가로 1600픽셀 정도면 충분합니다.
')
on conflict (lang, slug) do nothing;
