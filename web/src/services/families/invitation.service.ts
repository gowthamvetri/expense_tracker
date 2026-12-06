import { api } from '@/lib/api/client';
import { ApiSuccessResponse } from '@/lib/api/types';
import { CreateInvitationFormValues } from '@/schemas/families/family.schemas';
import {
  CreatedInvitation,
  FamilySummary,
  InvitationListItem,
} from '@/types/families/family.types';

export async function getInvitations(
  familyId: string,
): Promise<InvitationListItem[]> {
  const { data } = await api.get<
    ApiSuccessResponse<{ items: InvitationListItem[] }>
  >(`/families/${familyId}/invitations`);
  return data.data.items;
}

export async function createInvitation(
  familyId: string,
  payload: CreateInvitationFormValues,
): Promise<CreatedInvitation> {
  const { data } = await api.post<ApiSuccessResponse<CreatedInvitation>>(
    `/families/${familyId}/invitations`,
    payload,
  );
  return data.data;
}

export async function revokeInvitation(
  familyId: string,
  invitationId: string,
): Promise<void> {
  await api.delete(`/families/${familyId}/invitations/${invitationId}`);
}

export async function joinFamilyByCode(code: string): Promise<FamilySummary> {
  const { data } = await api.post<
    ApiSuccessResponse<{ family: FamilySummary }>
  >('/families/join', { code });
  return data.data.family;
}
