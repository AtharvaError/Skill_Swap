import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * The web app can forward browser requests to this API through its own
 * /api route, so cookies are first-party. The proxy proves itself with
 * PROXY_SECRET; only then are its client-IP and path-prefix headers used.
 */
export function fromTrustedProxy(req: Pick<Request, 'headers'>): boolean {
  const secret = process.env.PROXY_SECRET;
  const given = req.headers['x-proxy-secret'];
  if (!secret || typeof given !== 'string' || given.length !== secret.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

/** The browser's IP address, for rate limits. */
export function clientIp(req: Pick<Request, 'headers' | 'ip'>): string {
  const forwarded = req.headers['x-client-ip'];
  if (typeof forwarded === 'string' && forwarded && fromTrustedProxy(req)) {
    return forwarded;
  }
  return req.ip ?? 'unknown';
}

/** "/api" when the request came through the web app's proxy, else "". */
export function pathPrefix(req: Pick<Request, 'headers'>): string {
  return req.headers['x-forwarded-prefix'] === '/api' && fromTrustedProxy(req)
    ? '/api'
    : '';
}

/** Rate-limits by the real browser IP, also behind the web app's proxy. */
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    return Promise.resolve(clientIp(req as Request));
  }
}
