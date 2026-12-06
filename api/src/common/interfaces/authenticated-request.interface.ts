import { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

export interface ActiveMembership {
  id: string;
  familyId: string;
  userId: string;
  role: 'owner' | 'member';
}

export interface AuthenticatedRequest extends Request {
  requestId?: string;
  user?: AuthenticatedUser;
  membership?: ActiveMembership;
}
