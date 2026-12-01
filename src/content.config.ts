import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const TOPICS = [
  'security',
  'web-design',
  'ai',
  'branding',
  'marketing',
] as const;

export type TopicSlug = (typeof TOPICS)[number];

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().min(5).max(120),
    description: z.string().min(20).max(200),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    topic: z.enum(TOPICS),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    canonicalUrl: z.string().url().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    category: z.enum(['product', 'client-work', 'experiment']),
    status: z.enum(['live', 'in-development', 'archived']),
    year: z.string(),
    url: z.string().url().optional(),
    repoUrl: z.string().url().optional(),
    stack: z.array(z.string()),
    highlights: z.array(z.string()).default([]),
    order: z.number().default(10),
  }),
});

export const collections = { articles, projects };
