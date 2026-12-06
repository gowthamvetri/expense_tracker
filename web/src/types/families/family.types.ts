export type FamilyRole = 'owner' | 'member';

export interface FamilySummary {
  id: string;
  name: string;
  currency: 'INR';
  timezone: string;
  role: FamilyRole;
  memberCount: number;
  createdAt?: string;
}

export interface FamilyMember {
  userId: string;
  name: string;
  email: string;
  role: FamilyRole;
  joinedAt: string;
}

export type InvitationStatus = 'active' | 'used' | 'expired' | 'revoked';

export interface InvitationListItem {
  id: string;
  codeHint: string;
  status: InvitationStatus;
  usedCount: number;
  maxUses: number;
  expiresAt: string;
  createdAt: string;
}

export interface CreatedInvitation {
  id: string;
  code: string;
  link: string;
  expiresAt: string;
  maxUses: number;
}
