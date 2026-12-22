import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { google } from 'googleapis';
import { PrismaService } from '../prisma/prisma.service';
import { CreditsService } from '../credits/credits.service';
import { SIGNUP_BONUS } from '../credits/credits.rules';
import { MailService } from '../mail/mail.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
// Don't email another link while a fresh one (under 2 minutes old) exists.
const RESET_RESEND_AFTER_MS = 2 * 60 * 1000;

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

const frontendBase = () =>
  (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private creditsService: CreditsService,
    private mailService: MailService,
  ) {}

  async signup(dto: SignupDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    // An invite link from an account that no longer exists is ignored.
    const referrer = dto.ref
      ? await this.prisma.user.findUnique({
          where: { id: dto.ref },
          select: { id: true },
        })
      : null;
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        referredById: referrer?.id,
      },
    });

    await this.creditsService.grantOnce({
      userId: user.id,
      amount: SIGNUP_BONUS,
      type: 'SIGNUP_BONUS',
      description: 'Welcome bonus',
      key: 'signup',
    });

    await this.sendVerificationEmail(user.id);
    return this.issueTokens(user.id, user.email);
  }

  /**
   * Emails a link that confirms the address. Does nothing for an account
   * that is already verified, or while a link sent under 2 minutes ago is
   * still fresh, so the endpoint can't be used to flood an inbox.
   */
  async sendVerificationEmail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        name: true,
        emailVerifiedAt: true,
        emailVerifyExpires: true,
      },
    });
    if (!user || user.emailVerifiedAt) return;

    const issuedRecently =
      user.emailVerifyExpires &&
      user.emailVerifyExpires.getTime() - VERIFY_TOKEN_TTL_MS >
        Date.now() - RESET_RESEND_AFTER_MS;
    if (issuedRecently) return;

    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        emailVerifyHash: sha256(token),
        emailVerifyExpires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
      },
    });

    await this.mailService.send(
      user.email,
      'Confirm your SkillSwap email',
      [
        `Hi ${user.name},`,
        '',
        'Confirm your email to start connecting with other members. The link expires in 24 hours:',
        '',
        `${frontendBase()}/verify-email?token=${token}`,
        '',
        "If you didn't create a SkillSwap account, you can ignore this email.",
      ].join('\n'),
    );
  }

  /** Confirms the address the link was sent to. Works without signing in. */
  async verifyEmail(token: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        emailVerifyHash: sha256(token),
        emailVerifyExpires: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!user) {
      throw new BadRequestException(
        'This confirmation link is invalid or has expired. Sign in to get a new one.',
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
        emailVerifyHash: null,
        emailVerifyExpires: null,
      },
    });
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');
    // Only revealed after the password is proven, so it can't be probed.
    if (user.suspendedAt) {
      throw new ForbiddenException('This account has been suspended');
    }

    return this.issueTokens(user.id, user.email);
  }

  /** Sign in with Google needs the OAuth client and its own redirect URI. */
  googleConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_LOGIN_REDIRECT_URI,
    );
  }

  private googleClient() {
    return new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_LOGIN_REDIRECT_URI,
    );
  }

  googleAuthUrl(state: string) {
    return this.googleClient().generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      state,
      prompt: 'select_account',
    });
  }

  /**
   * Exchanges Google's code for a verified identity and signs the user in,
   * creating an account on first use.
   *
   * An existing password account is not linked automatically: anyone can sign
   * up with an email they don't own, and linking would hand that account (and
   * its password) to whoever registered it first. Those users sign in with
   * their password, or reset it by email.
   */
  async googleSignIn(code: string) {
    const client = this.googleClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) {
      throw new UnauthorizedException('Google did not return an identity');
    }
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const profile = ticket.getPayload();
    if (!profile?.sub || !profile.email || !profile.email_verified) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    let user = await this.prisma.user.findUnique({
      where: { googleId: profile.sub },
    });

    if (!user) {
      const email = profile.email.toLowerCase();
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }

      user = await this.prisma.user.create({
        data: {
          email,
          name: (profile.name?.trim() || email.split('@')[0]).slice(0, 100),
          googleId: profile.sub,
          avatarUrl: profile.picture ?? null,
          // Google has already confirmed this address.
          emailVerifiedAt: new Date(),
          // Unusable random password; "Forgot password" can set a real one.
          passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
        },
      });
      await this.creditsService.grantOnce({
        userId: user.id,
        amount: SIGNUP_BONUS,
        type: 'SIGNUP_BONUS',
        description: 'Welcome bonus',
        key: 'signup',
      });
    }

    if (user.suspendedAt) {
      throw new ForbiddenException('This account has been suspended');
    }
    return this.issueTokens(user.id, user.email);
  }

  async logout(userId: string) {
    await this.prisma.user.updateMany({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
  }

  /**
   * Deletes the account and everything that belongs to it (the schema
   * cascades). The user types their email to confirm. Learners in upcoming
   * lessons this user would have taught get their held credits back first.
   */
  async deleteAccount(userId: string, confirmEmail: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, name: true },
    });
    if (confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      throw new BadRequestException(
        'Type the email address of your account to delete it',
      );
    }

    await this.creditsService.transaction(async (tx) => {
      const lessons = await tx.session.findMany({
        where: {
          status: 'SCHEDULED',
          teacherId: userId,
          creditCost: { gt: 0 },
        },
        select: {
          id: true,
          topic: true,
          creditCost: true,
          match: { select: { userAId: true, userBId: true } },
        },
      });
      for (const lesson of lessons) {
        const learnerId =
          lesson.match.userAId === userId
            ? lesson.match.userBId
            : lesson.match.userAId;
        await this.creditsService.grant(tx, {
          userId: learnerId,
          amount: lesson.creditCost,
          type: 'LESSON_REFUND',
          description: `Refund: ${lesson.topic ?? 'lesson'} was cancelled because ${user.name} left SkillSwap`,
          key: `session:${lesson.id}:refund`,
          sessionId: lesson.id,
        });
      }
      await tx.user.delete({ where: { id: userId } });
    });
    this.logger.log(`Account ${userId} deleted by its owner`);
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user || !user.refreshTokenHash || user.suspendedAt) {
      throw new UnauthorizedException('Access Denied');
    }

    const presented = Buffer.from(this.hashRefreshToken(refreshToken));
    const stored = Buffer.from(user.refreshTokenHash);
    if (
      presented.length !== stored.length ||
      !timingSafeEqual(presented, stored)
    ) {
      throw new UnauthorizedException('Access Denied');
    }

    return this.issueTokens(user.id, user.email);
  }

  /**
   * Emails a single-use reset link. Always succeeds from the caller's point
   * of view, so the response never reveals whether an email is registered.
   */
  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        suspendedAt: true,
        passwordResetExpires: true,
      },
    });
    if (!user || user.suspendedAt) return;

    const issuedRecently =
      user.passwordResetExpires &&
      user.passwordResetExpires.getTime() - RESET_TOKEN_TTL_MS >
        Date.now() - RESET_RESEND_AFTER_MS;
    if (issuedRecently) return;

    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetHash: sha256(token),
        passwordResetExpires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    await this.mailService.send(
      email,
      'Reset your SkillSwap password',
      [
        `Hi ${user.name},`,
        '',
        'Use this link to choose a new password. It works once and expires in an hour:',
        '',
        `${frontendBase()}/reset-password?token=${token}`,
        '',
        "If you didn't ask for this, you can ignore this email.",
      ].join('\n'),
    );
  }

  /** Sets a new password and signs the account out everywhere. */
  async resetPassword(token: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetHash: sha256(token),
        passwordResetExpires: { gt: new Date() },
        suspendedAt: null,
      },
      select: { id: true },
    });
    if (!user) {
      throw new BadRequestException(
        'This reset link is invalid or has expired. Request a new one.',
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(password, 10),
        passwordResetHash: null,
        passwordResetExpires: null,
        refreshTokenHash: null,
      },
    });
    this.logger.log(`Password reset for user ${user.id}`);
  }

  private async issueTokens(userId: string, email: string) {
    const payload = { sub: userId, email };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_SECRET!,
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET!,
        expiresIn: '7d',
      }),
    ]);

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: this.hashRefreshToken(refreshToken) },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  /**
   * Refresh tokens are long random-looking JWTs, so a fast hash is enough.
   * bcrypt must not be used here: it only reads the first 72 bytes, which are
   * identical for every token issued to the same user, so rotated tokens
   * would keep matching.
   */
  private hashRefreshToken(refreshToken: string) {
    return createHash('sha256').update(refreshToken).digest('hex');
  }
}
