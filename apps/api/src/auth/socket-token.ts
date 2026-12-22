import type { JwtService } from '@nestjs/jwt';

// Chat connects straight to the API, where the browser may not send the
// session cookie (it belongs to the web app's domain). The page instead asks
// for this one-minute token through the web app and hands it to Socket.IO.
// A separate secret keeps it from working as an access token.
const socketSecret = () => `${process.env.JWT_SECRET!}:socket`;

export function signSocketToken(jwt: JwtService, userId: string) {
  return jwt.signAsync(
    { sub: userId },
    { secret: socketSecret(), expiresIn: '60s' },
  );
}

export async function verifySocketToken(jwt: JwtService, token: string) {
  const { sub } = await jwt.verifyAsync<{ sub: string }>(token, {
    secret: socketSecret(),
  });
  return sub;
}
