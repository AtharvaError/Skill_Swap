import { BadRequestException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { JwtService } from '@nestjs/jwt';
import type { CreditsService } from '../credits/credits.service';
import type { MailService } from '../mail/mail.service';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

describe('AuthService email verification', () => {
  const prisma = {
    user: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
  };
  const mail = { send: jest.fn() };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    {} as JwtService,
    {} as CreditsService,
    mail as unknown as MailService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('emails a link whose token is stored only as a hash', async () => {
    prisma.user.findUnique.mockResolvedValue({
      email: 'ana@example.com',
      name: 'Ana',
      emailVerifiedAt: null,
      emailVerifyExpires: null,
    });

    await service.sendVerificationEmail('u1');

    const [to, , text] = mail.send.mock.calls[0] as [string, string, string];
    const token = /verify-email\?token=([0-9a-f]{64})/.exec(text)?.[1] ?? '';
    expect(to).toBe('ana@example.com');
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: expect.objectContaining({
        emailVerifyHash: sha256(token),
      }) as unknown,
    });
  });

  it('sends nothing to an account that is already confirmed', async () => {
    prisma.user.findUnique.mockResolvedValue({ emailVerifiedAt: new Date() });
    await service.sendVerificationEmail('u1');
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('confirms the account that owns the token', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'u1' });

    await service.verifyEmail('a'.repeat(64));

    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          emailVerifyHash: sha256('a'.repeat(64)),
        }) as unknown,
      }),
    );
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: expect.objectContaining({ emailVerifyHash: null }) as unknown,
    });
  });

  it('rejects an unknown or expired token', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(service.verifyEmail('b'.repeat(64))).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
