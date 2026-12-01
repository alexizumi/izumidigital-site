import type { TopicSlug } from '@/content.config';

export const SITE = {
  name: 'Izumi Digital',
  author: 'Alex Izumi',
  role: 'Helpdesk & Security Engineer · Builder & Writer',
  url: 'https://izumidigital.pt',
  email: 'alex@izumidigital.pt',
  tagline: 'Notes on security, web design, AI, branding, and building on the modern web.',
  description:
    'Izumi Digital is Alex Izumi’s independent publication and personal hub exploring cybersecurity, web design, AI workflows, branding, marketing, and side projects.',
  disclaimer:
    'Opinions, articles, and experiments published here are strictly my own and do not represent the views of my employer.',
  nav: [
    { label: 'Articles', href: '/articles/' },
    { label: 'Projects', href: '/projects/' },
    { label: 'About', href: '/about/' },
  ],
} as const;

export interface TopicMeta {
  slug: TopicSlug;
  label: string;
  shortLabel: string;
  description: string;
}

export const TOPIC_META: Record<TopicSlug, TopicMeta> = {
  security: {
    slug: 'security',
    label: 'Security',
    shortLabel: 'Security',
    description:
      'Practical web security, hardening lessons, incident response takeaways, and defensive engineering.',
  },
  'web-design': {
    slug: 'web-design',
    label: 'Web Design',
    shortLabel: 'Web Design',
    description:
      'Interface craft, static-first architecture, performance, accessibility, and resilient front-end systems.',
  },
  ai: {
    slug: 'ai',
    label: 'AI',
    shortLabel: 'AI',
    description:
      'Pragmatic AI workflows, engineering guardrails, automation experiments, and shipping smarter without hype.',
  },
  branding: {
    slug: 'branding',
    label: 'Branding',
    shortLabel: 'Branding',
    description:
      'Positioning, visual clarity, design systems, and building memorable digital identities.',
  },
  marketing: {
    slug: 'marketing',
    label: 'Marketing',
    shortLabel: 'Marketing',
    description:
      'Content strategy, technical SEO, audience building, and sustainable digital growth.',
  },
};

export const TOPIC_LIST: TopicMeta[] = Object.values(TOPIC_META);
