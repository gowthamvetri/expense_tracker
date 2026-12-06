import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Response } from 'express';
import { ERROR_CODES } from '../constants/error-codes';
import { AppException, ErrorDetail } from '../exceptions/app.exception';
import { ApiErrorResponse } from '../interfaces/api-response.interface';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<AuthenticatedRequest>();
    const res = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ERROR_CODES.INTERNAL_ERROR;
    let message = 'An unexpected error occurred';
    let details: ErrorDetail[] | undefined;

    if (exception instanceof AppException) {
      status = exception.getStatus();
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof ThrottlerException) {
      status = HttpStatus.TOO_MANY_REQUESTS;
      code = ERROR_CODES.RATE_LIMITED;
      message = 'Too many requests, please try again later';
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const obj = response as Record<string, unknown>;
        if (typeof obj.code === 'string') {
          code = obj.code;
        } else if (status === HttpStatus.BAD_REQUEST) {
          code = ERROR_CODES.VALIDATION_ERROR;
        } else if (status === HttpStatus.UNAUTHORIZED) {
          code = ERROR_CODES.UNAUTHENTICATED;
        } else if (status === HttpStatus.FORBIDDEN) {
          code = ERROR_CODES.INSUFFICIENT_FAMILY_ROLE;
        }
        if (Array.isArray(obj.details)) {
          details = obj.details as ErrorDetail[];
        }
        if (typeof obj.message === 'string') {
          message = obj.message;
        } else if (Array.isArray(obj.message)) {
          message = 'Validation failed';
          details = obj.message.map((m) => ({ message: String(m) }));
        }
      }
    } else if (this.isMongoDuplicateError(exception)) {
      status = HttpStatus.CONFLICT;
      code = ERROR_CODES.VALIDATION_ERROR;
      message = 'Resource already exists';
    } else if (this.isMongooseCastError(exception)) {
      status = HttpStatus.BAD_REQUEST;
      code = ERROR_CODES.VALIDATION_ERROR;
      message = 'Invalid identifier format';
    }

    const logPayload = {
      requestId: req.requestId,
      userId: req.user?.id,
      method: req.method,
      path: req.originalUrl,
      status,
      code,
    };

    if (status >= 500) {
      this.logger.error(
        JSON.stringify(logPayload),
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(JSON.stringify(logPayload));
    }

    const body: ApiErrorResponse = {
      success: false,
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
        ...(req.requestId ? { requestId: req.requestId } : {}),
      },
    };

    res.status(status).json(body);
  }

  private isMongoDuplicateError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    );
  }

  private isMongooseCastError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'CastError'
    );
  }
}
