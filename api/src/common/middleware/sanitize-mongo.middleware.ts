import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

function stripDollarAndDotKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(stripDollarAndDotKeys);
  }
  if (obj !== null && typeof obj === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripDollarAndDotKeys(value);
    }
    return clean;
  }
  return obj;
}

@Injectable()
export class SanitizeMongoMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    if (req.body && typeof req.body === 'object') {
      req.body = stripDollarAndDotKeys(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      const sanitized = stripDollarAndDotKeys(req.query) as Request['query'];
      Object.keys(req.query).forEach((k) => {
        if (!(k in sanitized)) {
          delete req.query[k];
        } else {
          req.query[k] = sanitized[k];
        }
      });
    }
    next();
  }
}
