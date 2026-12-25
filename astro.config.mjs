import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';

// Vercel fills this in with your real address when it builds the site.
const address = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  // Used by RSS and language links.
  site: address ? `https://${address}` : 'http://localhost:4321',
  trailingSlash: 'always',
  // Pages that show posts are made on request, so edits in Supabase appear right away.
  adapter: vercel(),
  env: {
    schema: {
      SUPABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_PUBLISHABLE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
