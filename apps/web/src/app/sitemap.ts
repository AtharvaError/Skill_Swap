import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { fetchPublic } from '@/lib/server-api';
import { SKILLS } from '@/lib/skills';

// Rebuilt hourly so newly public profiles show up.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = (await fetchPublic<{ id: string; createdAt: string }[]>('/public/profiles')) ?? [];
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
    ...profiles.map((p) => ({
      url: `${siteUrl}/u/${p.id}`,
      lastModified: p.createdAt,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
  ];
}
