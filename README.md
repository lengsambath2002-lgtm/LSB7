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
| Write a post | Add a row to `posts` in the Supabase Table Editor. `body` is Markdown |
| Publish it | Set `draft` to `false` |
| Link two languages | Give both rows the same `slug` |
| Use a picture in a post | Upload it to the `images` bucket in Storage and paste its URL |
| Change name, intro, links | `src/site.ts` |
| Show and edit About | Delete the `hidden: true` line in `src/content/pages/en/about.md` and `ko/about.md`, then write your text |
| Edit projects | `src/content/projects/projects.yaml` |
| Add to the Photos page | Put files in `src/content/photos/` and list them in `photos.yaml`. The page appears once there is a photo |
| Change colors | The top of `src/styles/global.css` |

## Publishing

The blog is set up for Vercel. Add the two `.env` values to the Vercel project under Settings > Environment Variables. The site address is filled in automatically.
Photos may contain location data, so check originals before making the repository or bucket public.
