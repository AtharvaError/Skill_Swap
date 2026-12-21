import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { google } from 'googleapis';
import { AuthService } from './auth.service';

// Google's token exchange and ID-token check, replaced with a fixed profile.
function mockGoogleProfile(profile: Record<string, unknown>) {
  jest.spyOn(google.auth, 'OAuth2').mockImplementation(
    () =>
      ({
        getToken: jest.fn().mockResolvedValue({ tokens: { id_token: 'x' } }),
        verifyIdToken: jest
          .fn()
          .mockResolvedValue({ getPayload: () => profile }),
      }) as never,
  );
}

function makeService(users: { findUnique: jest.Mock; create?: jest.Mock }) {
  const prisma = { user: { update: jest.fn(), ...users } };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
  const credits = { grantOnce: jest.fn() };
  const service = new AuthService(
    prisma as never,
    jwt as never,
    credits as never,
    {} as never,
  );
  return { service, prisma, credits };
}

describe('AuthService.googleSignIn', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = 'a';
    process.env.JWT_REFRESH_SECRET = 'b';
  });
  afterEach(() => jest.restoreAllMocks());

  const profile = {
    sub: 'google-123',
    email: 'Ana@Example.com',
    email_verified: true,
    name: 'Ana',
  };

  it('creates a new account on first sign-in', async () => {
    mockGoogleProfile(profile);
    const create = jest
      .fn()
      .mockResolvedValue({ id: 'u1', email: 'ana@example.com' });
    const { service, credits } = makeService({
      findUnique: jest.fn().mockResolvedValue(null),
      create,
    });

    await expect(service.googleSignIn('code')).resolves.toHaveProperty(
      'access_token',
    );
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'ana@example.com',
        googleId: 'google-123',
      }) as unknown,
    });
    expect(credits.grantOnce).toHaveBeenCalled();
  });

  it('refuses to take over an existing password account', async () => {
    mockGoogleProfile(profile);
    const create = jest.fn();
    const { service } = makeService({
      findUnique: jest
        .fn()
        .mockResolvedValueOnce(null) // no account linked to this Google id
        .mockResolvedValueOnce({ id: 'u0', email: 'ana@example.com' }),
      create,
    });

    await expect(service.googleSignIn('code')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects an unverified Google email', async () => {
    mockGoogleProfile({ ...profile, email_verified: false });
    const { service } = makeService({ findUnique: jest.fn() });

    await expect(service.googleSignIn('code')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
