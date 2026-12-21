import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Everything behind a login is useless to crawlers; keep them on the public
// pages. AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) are
// allowed by the "*" rule; add a rule per bot here to opt any of them out.
const PRIVATE = [
  '/dashboard',
  '/matches',
  '/chat',
  '/sessions',
  '/schedule',
  '/profile',
  '/users',
  '/leaderboard',
  '/rewards',
  '/admin',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
