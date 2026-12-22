import type { NextRequest } from 'next/server';

// Forwards /api/* to the API server, so the browser only ever talks to this
// site and its sign-in cookies are first-party (Safari and other browsers
// block third-party cookies). Enabled when API_PROXY_TARGET is set; the
// shared PROXY_SECRET tells the API it may trust the client IP sent along.

export const dynamic = 'force-dynamic';

const TARGET = process.env.API_PROXY_TARGET?.replace(/\/$/, '');
const SECRET = process.env.PROXY_SECRET;

// Hop-by-hop or rewritten headers that must not be copied across.
const SKIP_REQUEST = ['host', 'connection', 'content-length', 'x-proxy-secret', 'x-client-ip', 'x-forwarded-prefix'];
const SKIP_RESPONSE = ['content-encoding', 'content-length', 'transfer-encoding', 'connection'];

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!TARGET || !SECRET) return new Response('Not found', { status: 404 });

  const { path } = await params;
  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!SKIP_REQUEST.includes(key)) headers.set(key, value);
  });
  headers.set('x-proxy-secret', SECRET);
  headers.set('x-forwarded-prefix', '/api');
  // Vercel sets x-forwarded-for itself, so its first entry is the real client.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (ip) headers.set('x-client-ip', ip);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const upstream = await fetch(`${TARGET}/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`, {
    method: req.method,
    headers,
    body: hasBody ? await req.arrayBuffer() : undefined,
    redirect: 'manual',
    cache: 'no-store',
  });

  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!SKIP_RESPONSE.includes(key) && key !== 'set-cookie') out.set(key, value);
  });
  for (const cookie of upstream.headers.getSetCookie()) out.append('set-cookie', cookie);

  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
