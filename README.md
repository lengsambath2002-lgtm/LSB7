# LSB7

Live at https://lsb7.vercel.app

English is at `/`, Korean at `/ko/`. Posts are stored in Supabase; everything else is in this folder.

## Connect Supabase

1. Create a project at https://supabase.com.
2. Run `npx supabase login`, `npx supabase link --project-ref <your project ref>`, then `npx supabase db push --remote --include-seed` (leave out `--include-seed` to skip the sample posts).
3. Put the project URL and publishable key in `.env`. Never use the secret or `service_role` key here.
4. Run `npm run dev` and open http://localhost:4321.

## Everyday use

| I want to | Do this |
| --- | --- |
| Write or edit a post | Sign in at `/admin/`, write, then choose Publish. Drafts stay hidden |
| Write in two languages | Use the English and 한국어 buttons in the editor |
| Use a picture in a post | Choose Add picture in the editor, type `/` in the text, or drop or paste a picture |
| Change name, intro, links | `src/site.ts` |
| Change what Google shows | The `seo` part of `src/site.ts` |
| Edit About | Change `src/content/pages/en/about.md` and `ko/about.md`. Add `hidden: true` under the title to hide the page |
| Add or edit a project | Sign in at `/admin/` and choose Projects |
| Add to the Photos page | Put files in `src/content/photos/` and list them in `photos.yaml`. The page appears once there is a photo |
| Change colors | The top of `src/styles/global.css` |

## Who can edit

Only accounts listed in `private.owners` can use the editor. To add one, choose a user ID such as `writer`. Under Authentication in Supabase, add a user with the email `writer@lsb7.vercel.app` and a strong password, and turn on Auto Confirm. The address is only a label: sign in with `writer`, and set a new password in Supabase if you forget it. Then run this in the SQL Editor:

```sql
insert into private.owners select id from auth.users where email = 'writer@lsb7.vercel.app';
```

## Publishing

The blog is set up for Vercel. Add the two `.env` values to the Vercel project under Settings > Environment Variables. The site address is filled in automatically.
Photos may contain location data, so check originals before making the repository or bucket public.

## Tests

`npm test` builds the site and checks it in Chrome, Firefox and Safari's engine: pages, the editor, phone layout, colours and keyboard use. It uses made-up posts, so your real ones are never touched. Run `npx playwright install` once first. GitHub runs the same tests on every push to `main` and every pull request.
