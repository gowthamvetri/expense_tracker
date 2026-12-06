import { SetMetadata } from '@nestjs/common';

export const FAMILY_ROLES_KEY = 'familyRoles';
export const FamilyRoles = (...roles: Array<'owner' | 'member'>) =>
  SetMetadata(FAMILY_ROLES_KEY, roles);
