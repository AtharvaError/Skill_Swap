import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Logger,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'crypto';
import type { Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/password-reset.dto';
import { AuthGuard } from './auth.guard';
import { UserId } from './current-user.decorator';
import { generateToken } from './csrf.config';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
} from './cookie.config';
import type { JwtPayload } from './current-user.decorator';
import { pathPrefix } from './proxy';
import { signSocketToken } from './socket-token';

// Ties Google's redirect back to the browser that started the sign-in.
const GOOGLE_STATE_COOKIE = 'google_oauth_state';
const googleStateCookieOptions = (req: Request) => ({
  httpOnly: true,
  // Lax is enough: Google's redirect back is a top-level GET navigation.
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: `${pathPrefix(req)}/auth/google`,
});

function frontendUrl(path: string) {
  const base = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(
    /\/$/,
    '',
  );
  return `${base}${path}`;
}

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private jwtService: JwtService,
  ) {}

  @Get('csrf')
  getCsrfToken(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return { csrfToken: generateToken(req, res) };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('signup')
  async signup(
    @Body() dto: SignupDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.signup(dto);
    this.setCookies(req, res, tokens.access_token, tokens.refresh_token);
    return { message: 'Signup successful' };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(200)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.login(dto);
    this.setCookies(req, res, tokens.access_token, tokens.refresh_token);
    return { message: 'Login successful' };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Get('google')
  googleStart(@Req() req: Request, @Res() res: Response) {
    if (!this.authService.googleConfigured()) {
      return res.redirect(frontendUrl('/login?error=google_unavailable'));
    }
    const state = randomBytes(32).toString('hex');
    res.cookie(GOOGLE_STATE_COOKIE, state, {
      ...googleStateCookieOptions(req),
      maxAge: 10 * 60 * 1000,
    });
    return res.redirect(this.authService.googleAuthUrl(state));
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const expected = (req.cookies as Record<string, string> | undefined)?.[
      GOOGLE_STATE_COOKIE
    ];
    res.clearCookie(GOOGLE_STATE_COOKIE, googleStateCookieOptions(req));

    // A browser redirect from Google: every outcome goes back to the web app.
    try {
      if (
        !code ||
        !state ||
        !expected ||
        state.length !== expected.length ||
        !timingSafeEqual(Buffer.from(state), Buffer.from(expected))
      ) {
        throw new UnauthorizedException('Invalid OAuth state');
      }
      const tokens = await this.authService.googleSignIn(code);
      this.setCookies(req, res, tokens.access_token, tokens.refresh_token);
      return res.redirect(frontendUrl('/dashboard'));
    } catch (error) {
      const reason =
        error instanceof ConflictException
          ? 'google_account_exists'
          : error instanceof ForbiddenException
            ? 'suspended'
            : 'google_failed';
      this.logger.warn(`Google sign-in failed: ${(error as Error).message}`);
      return res.redirect(frontendUrl(`/login?error=${reason}`));
    }
  }

  @HttpCode(200)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = this.readRefreshToken(req);
    if (refreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync<JwtPayload>(
          refreshToken,
          { secret: process.env.JWT_REFRESH_SECRET! },
        );
        await this.authService.logout(payload.sub);
      } catch {
        // An invalid or expired refresh token still gets its cookies cleared.
      }
    }

    this.clearCookies(req, res);
    return { message: 'Logout successful' };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);
    return {
      message:
        'If an account exists for that email, a reset link is on its way.',
    };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(200)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.authService.verifyEmail(dto.token);
    return { message: 'Email confirmed.' };
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @Post('resend-verification')
  async resendVerification(@UserId() userId: string) {
    await this.authService.sendVerificationEmail(userId);
    return {
      message: 'If your email is unconfirmed, a new link is on its way.',
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto.token, dto.password);
    return { message: 'Password updated. You can sign in now.' };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @HttpCode(200)
  @Post('delete-account')
  async deleteAccount(
    @UserId() userId: string,
    @Body() dto: DeleteAccountDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.deleteAccount(userId, dto.email);
    this.clearCookies(req, res);
    return { message: 'Your account was deleted' };
  }

  @UseGuards(AuthGuard)
  @Get('socket-token')
  async socketToken(@UserId() userId: string) {
    return { token: await signSocketToken(this.jwtService, userId) };
  }

  @HttpCode(200)
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = this.readRefreshToken(req);
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(
        refreshToken,
        { secret: process.env.JWT_REFRESH_SECRET! },
      );
      const tokens = await this.authService.refreshTokens(
        payload.sub,
        refreshToken,
      );
      this.setCookies(req, res, tokens.access_token, tokens.refresh_token);
      return { message: 'Tokens refreshed' };
    } catch {
      this.clearCookies(req, res);
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private readRefreshToken(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[
      REFRESH_COOKIE
    ];
  }

  private setCookies(
    req: Request,
    res: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    res.cookie(ACCESS_COOKIE, accessToken, {
      ...accessCookieOptions(),
      maxAge: 15 * 60 * 1000, // 15 minutes
    });
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...refreshCookieOptions(pathPrefix(req)),
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }

  private clearCookies(req: Request, res: Response) {
    res.clearCookie(ACCESS_COOKIE, accessCookieOptions());
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions(pathPrefix(req)));
  }
}
