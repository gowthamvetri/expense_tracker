import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES } from '../../../common/constants/error-codes';
import { FAMILY_ROLES_KEY } from '../../../common/decorators/family-roles.decorator';
import { AppException } from '../../../common/exceptions/app.exception';
import { AuthenticatedRequest } from '../../../common/interfaces/authenticated-request.interface';

@Injectable()
export class FamilyRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<
      Array<'owner' | 'member'>
    >(FAMILY_ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const role = req.membership?.role;
    if (!role || !requiredRoles.includes(role)) {
      throw new AppException(
        ERROR_CODES.INSUFFICIENT_FAMILY_ROLE,
        HttpStatus.FORBIDDEN,
        'Only the family owner can perform this action',
      );
    }

    return true;
  }
}
