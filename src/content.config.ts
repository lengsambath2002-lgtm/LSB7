import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const both = z.object({ en: z.string(), ko: z.string() });

export const collections = {
  pages: defineCollection({
    loader: glob({ pattern: '{en,ko}/*.md', base: './src/content/pages' }),
    schema: z.object({ title: z.string(), hidden: z.boolean().default(false) }),
  }),
  projects: defineCollection({
    loader: file('./src/content/projects/projects.yaml'),
    schema: z.object({ order: z.number(), year: z.string(), title: both, description: both, url: z.url().optional() }),
  }),
  photos: defineCollection({
    loader: file('./src/content/photos/photos.yaml'),
    schema: ({ image }) => z.object({ order: z.number(), image: image(), caption: both }),
  }),
};
