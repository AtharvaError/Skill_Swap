import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { SKILLS } from '@/lib/skills';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/skills`, changeFrequency: 'weekly', priority: 0.9 },
    ...SKILLS.map((s) => ({
      url: `${siteUrl}/skills/${s.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${siteUrl}/signup`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/login`, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
