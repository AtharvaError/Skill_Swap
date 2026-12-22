// For server components: they call the API directly, not through /api.
const base = (
  process.env.API_PROXY_TARGET ||
  (process.env.NEXT_PUBLIC_API_URL?.startsWith('http') ? process.env.NEXT_PUBLIC_API_URL : '') ||
  'http://localhost:3001'
).replace(/\/$/, '');

/** GETs a signed-out API route, cached for 10 minutes. Null on any failure. */
export async function fetchPublic<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${base}${path}`, { next: { revalidate: 600 } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export interface IndexableProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  college: string | null;
  ratingAvg: number | null;
  reviewCount: number;
  createdAt: string;
  teaches: { name: string; proficiency: string }[];
  learns: string[];
}
