import { HttpStatus, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import { ChangePasswordDto } from '../users/dto/change-password.dto';
import { PublicUserShape, UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokensService } from './tokens.service';

const COMMON_PASSWORD_DENYLIST = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  'qwerty123',
  'admin123',
]);

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokensService: TokensService,
  ) {}

  async register(
    dto: RegisterDto,
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{
    user: PublicUserShape;
    accessToken: string;
    refreshToken: string;
  }> {
    if (COMMON_PASSWORD_DENYLIST.has(dto.password.toLowerCase())) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        'Password is too common',
        [{ field: 'password', message: 'choose a stronger password' }],
      );
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const user = await this.usersService.createUser({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    const tokens = await this.tokensService.issueSessionTokens(
      user._id.toString(),
      meta,
    );

    return {
      user: this.usersService.toPublicUser(user),
      ...tokens,
    };
  }

  async login(
    dto: LoginDto,
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{
    user: PublicUserShape;
    accessToken: string;
    refreshToken: string;
  }> {
    const user = await this.usersService.findByEmail(dto.email, true);
    if (!user) {
      throw new AppException(
        ERROR_CODES.INVALID_CREDENTIALS,
        HttpStatus.UNAUTHORIZED,
        'Invalid email or password',
      );
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new AppException(
        ERROR_CODES.INVALID_CREDENTIALS,
        HttpStatus.UNAUTHORIZED,
        'Invalid email or password',
      );
    }

    const tokens = await this.tokensService.issueSessionTokens(
      user._id.toString(),
      meta,
    );

    return {
      user: this.usersService.toPublicUser(user),
      ...tokens,
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    if (!rawRefreshToken) {
      throw new AppException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
        'Missing refresh token',
      );
    }

    const rotated = await this.tokensService.rotateRefreshToken(
      rawRefreshToken,
      meta,
    );

    return {
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (rawRefreshToken) {
      await this.tokensService.revokeByRawToken(rawRefreshToken);
    }
  }

  async getMe(userId: string): Promise<PublicUserShape> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new AppException(
        ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
        'Authentication required',
      );
    }
    return this.usersService.toPublicUser(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    await this.usersService.verifyAndUpdatePassword(userId, dto);
    await this.tokensService.revokeAllForUser(userId);
  }
}
