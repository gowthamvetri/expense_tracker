import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ChangePasswordDto } from '../users/dto/change-password.dto';
import { PublicUserShape } from '../users/users.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_COOKIE_NAME = 'refresh_token';
const SESSION_HINT_COOKIE_NAME = 'session_hint';

@Controller()
export class AuthController {
  private readonly isProd: boolean;
  private readonly refreshMaxAgeMs: number;

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    this.isProd = this.configService.get<boolean>('app.isProd', false);
    const days = this.configService.get<number>('jwt.refreshTtlDays', 30);
    this.refreshMaxAgeMs = days * 24 * 60 * 60 * 1000;
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('auth/register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUserShape; accessToken: string }> {
    const result = await this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });
    this.setAuthCookies(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('auth/login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUserShape; accessToken: string }> {
    const result = await this.authService.login(dto, {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });
    this.setAuthCookies(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('auth/refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ accessToken: string }> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    try {
      const result = await this.authService.refresh(rawToken, {
        userAgent: req.headers['user-agent'],
        ip: req.ip,
      });
      this.setAuthCookies(res, result.refreshToken);
      return { accessToken: result.accessToken };
    } catch (err) {
      this.clearAuthCookies(res);
      throw err;
    }
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('auth/logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.authService.logout(rawToken);
    this.clearAuthCookies(res);
  }

  @Get('auth/me')
  async me(@CurrentUser('id') userId: string): Promise<{ user: PublicUserShape }> {
    const user = await this.authService.getMe(userId);
    return { user };
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('users/me/password')
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.authService.changePassword(userId, dto);
  }

  private setAuthCookies(res: Response, refreshToken: string): void {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: this.isProd,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: this.refreshMaxAgeMs,
    });
    res.cookie(SESSION_HINT_COOKIE_NAME, '1', {
      httpOnly: false,
      secure: this.isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: this.refreshMaxAgeMs,
    });
  }

  private clearAuthCookies(res: Response): void {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: this.isProd,
      sameSite: 'lax',
      path: '/api/v1/auth',
    });
    res.clearCookie(SESSION_HINT_COOKIE_NAME, {
      httpOnly: false,
      secure: this.isProd,
      sameSite: 'lax',
      path: '/',
    });
  }
}
