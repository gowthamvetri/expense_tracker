import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SKIP_ENVELOPE_KEY } from '../decorators/skip-envelope.decorator';
import { ApiSuccessResponse } from '../interfaces/api-response.interface';

export interface EnvelopePayload<T> {
  data: T;
  meta?: Record<string, unknown>;
}

function isEnvelopePayload(val: unknown): val is EnvelopePayload<unknown> {
  return (
    typeof val === 'object' &&
    val !== null &&
    'data' in val &&
    'meta' in val &&
    Object.keys(val).every((k) => k === 'data' || k === 'meta')
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T, ApiSuccessResponse<T> | T>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T> | T> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) {
      return next.handle();
    }

    return next.handle().pipe(
      map((res) => {
        if (res === undefined || res === null) {
          return res;
        }
        if (isEnvelopePayload(res)) {
          return {
            success: true as const,
            data: res.data as T,
            ...(res.meta ? { meta: res.meta } : {}),
          };
        }
        return {
          success: true as const,
          data: res,
        };
      }),
    );
  }
}
