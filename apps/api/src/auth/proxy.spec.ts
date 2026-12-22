import { clientIp, pathPrefix } from './proxy';

describe('web app proxy headers', () => {
  const headers = (extra: Record<string, string>) => ({
    headers: {
      'x-client-ip': '203.0.113.9',
      'x-forwarded-prefix': '/api',
      ...extra,
    },
    ip: '10.0.0.1',
  });

  beforeEach(() => {
    process.env.PROXY_SECRET = 'proxy-secret-for-tests';
  });
  afterEach(() => {
    delete process.env.PROXY_SECRET;
  });

  it('trusts the client IP and prefix only with the right secret', () => {
    const req = headers({ 'x-proxy-secret': 'proxy-secret-for-tests' });
    expect(clientIp(req)).toBe('203.0.113.9');
    expect(pathPrefix(req)).toBe('/api');
  });

  it('ignores the headers from anyone else', () => {
    for (const secret of ['wrong-secret-for-testsss', '']) {
      const req = headers({ 'x-proxy-secret': secret });
      expect(clientIp(req)).toBe('10.0.0.1');
      expect(pathPrefix(req)).toBe('');
    }
  });

  it('ignores them when no secret is configured', () => {
    delete process.env.PROXY_SECRET;
    const req = headers({ 'x-proxy-secret': 'proxy-secret-for-tests' });
    expect(clientIp(req)).toBe('10.0.0.1');
  });
});
