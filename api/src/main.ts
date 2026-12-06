import { HttpStatus, ValidationError, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { ERROR_CODES } from './common/constants/error-codes';
import { AppException, ErrorDetail } from './common/exceptions/app.exception';

function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ErrorDetail[] {
  const details: ErrorDetail[] = [];
  for (const err of errors) {
    const field = parentPath ? `${parentPath}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) {
        details.push({ field, message });
      }
    }
    if (err.children && err.children.length > 0) {
      details.push(...flattenValidationErrors(err.children, field));
    }
  }
  return details;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet());
  app.use(cookieParser());

  const corsOrigins = configService.get<string[]>('app.corsOrigins', [
    'http://localhost:3000',
  ]);
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) =>
        new AppException(
          ERROR_CODES.VALIDATION_ERROR,
          HttpStatus.BAD_REQUEST,
          'Validation failed',
          flattenValidationErrors(errors),
        ),
    }),
  );

  app.enableShutdownHooks();

  const port = configService.get<number>('app.port', 4000);
  await app.listen(port);
}

void bootstrap();
