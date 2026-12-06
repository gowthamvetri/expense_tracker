import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import {
  ActiveMembership,
  AuthenticatedRequest,
} from '../interfaces/authenticated-request.interface';

export const CurrentMembership = createParamDecorator(
  (data: keyof ActiveMembership | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const membership = req.membership;
    return data ? membership?.[data] : membership;
  },
);
