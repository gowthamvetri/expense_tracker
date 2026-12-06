import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ERROR_CODES } from '../../../common/constants/error-codes';
import { AppException } from '../../../common/exceptions/app.exception';
import { AuthenticatedRequest } from '../../../common/interfaces/authenticated-request.interface';
import { MembershipsService } from '../memberships.service';

@Injectable()
export class FamilyMemberGuard implements CanActivate {
  constructor(private readonly membershipsService: MembershipsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const rawFamilyId = req.params?.familyId;
    const familyId = typeof rawFamilyId === 'string' ? rawFamilyId : undefined;
    const userId = req.user?.id;

    if (!userId) {
      throw new AppException(
        ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
        'Authentication required',
      );
    }

    if (!familyId || !Types.ObjectId.isValid(familyId)) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        'Invalid familyId format',
        [{ field: 'familyId', message: 'must be a valid ObjectId' }],
      );
    }

    const membership = await this.membershipsService.findActiveMembership(
      familyId,
      userId,
    );
    if (!membership) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    req.membership = {
      id: membership._id.toString(),
      familyId,
      userId,
      role: membership.role,
    };

    return true;
  }
}
