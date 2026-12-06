import { Controller, Get, HttpStatus } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { Public } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/exceptions/app.exception';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Public()
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    const db = this.connection.db;
    if (!db) {
      throw new AppException(
        ERROR_CODES.INTERNAL_ERROR,
        HttpStatus.SERVICE_UNAVAILABLE,
        'Database not connected',
      );
    }
    await db.admin().ping();
    return { status: 'ok' };
  }
}
