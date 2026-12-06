import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import { generateOpaqueToken, sha256Hex } from '../../common/utils/crypto.util';
import {
  RefreshToken,
  RefreshTokenDocument,
} from './schemas/refresh-token.schema';

@Injectable()
export class TokensService {
  private readonly refreshTtlDays: number;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
  ) {
    this.refreshTtlDays = this.configService.get<number>(
      'jwt.refreshTtlDays',
      30,
    );
  }

  signAccessToken(userId: string): string {
    return this.jwtService.sign({ sub: userId });
  }

  async issueSessionTokens(
    userId: string,
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = this.signAccessToken(userId);
    const refreshToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(refreshToken);
    const sessionId = randomUUID();
    const expiresAt = new Date(
      Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

    await this.refreshTokenModel.create({
      userId: new Types.ObjectId(userId),
      tokenHash,
      sessionId,
      expiresAt,
      userAgent: meta?.userAgent,
      ip: meta?.ip,
    });

    return { accessToken, refreshToken };
  }

  async rotateRefreshToken(
    rawToken: string,
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{ userId: string; accessToken: string; refreshToken: string }> {
    const tokenHash = sha256Hex(rawToken);
    const existing = await this.refreshTokenModel.findOne({ tokenHash }).exec();

    if (!existing) {
      throw new AppException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
        'Invalid refresh token',
      );
    }

    if (existing.revokedAt) {
      // Reuse detected: revoke the entire session chain
      await this.refreshTokenModel
        .updateMany(
          { sessionId: existing.sessionId, revokedAt: { $exists: false } },
          { $set: { revokedAt: new Date() } },
        )
        .exec();

      throw new AppException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
        'Refresh token reuse detected',
      );
    }

    if (existing.expiresAt.getTime() <= Date.now()) {
      throw new AppException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
        'Refresh token expired',
      );
    }

    const newRefreshToken = generateOpaqueToken(32);
    const newHash = sha256Hex(newRefreshToken);
    const expiresAt = new Date(
      Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

    await this.refreshTokenModel
      .updateOne(
        { _id: existing._id },
        { $set: { revokedAt: new Date(), replacedByHash: newHash } },
      )
      .exec();

    await this.refreshTokenModel.create({
      userId: existing.userId,
      tokenHash: newHash,
      sessionId: existing.sessionId,
      expiresAt,
      userAgent: meta?.userAgent,
      ip: meta?.ip,
    });

    const userId = existing.userId.toString();
    const accessToken = this.signAccessToken(userId);

    return { userId, accessToken, refreshToken: newRefreshToken };
  }

  async revokeByRawToken(rawToken: string): Promise<void> {
    const tokenHash = sha256Hex(rawToken);
    await this.refreshTokenModel
      .updateOne(
        { tokenHash, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      )
      .exec();
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.refreshTokenModel
      .updateMany(
        { userId: new Types.ObjectId(userId), revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      )
      .exec();
  }
}
