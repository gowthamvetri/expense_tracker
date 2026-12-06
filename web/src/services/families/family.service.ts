import { api } from '@/lib/api/client';
import { ApiSuccessResponse } from '@/lib/api/types';
import { CreateFamilyFormValues } from '@/schemas/families/family.schemas';
import { FamilyMember, FamilySummary } from '@/types/families/family.types';

export async function getFamilies(): Promise<FamilySummary[]> {
  const { data } = await api.get<
    ApiSuccessResponse<{ items: FamilySummary[] }>
  >('/families');
  return data.data.items;
}

export async function getFamily(familyId: string): Promise<FamilySummary> {
  const { data } = await api.get<
    ApiSuccessResponse<{ family: FamilySummary }>
  >(`/families/${familyId}`);
  return data.data.family;
}

export async function createFamily(
  payload: CreateFamilyFormValues,
): Promise<FamilySummary> {
  const { data } = await api.post<
    ApiSuccessResponse<{ family: FamilySummary }>
  >('/families', payload);
  return data.data.family;
}

export async function updateFamily(
  familyId: string,
  payload: { name?: string; timezone?: string },
): Promise<FamilySummary> {
  const { data } = await api.patch<
    ApiSuccessResponse<{ family: FamilySummary }>
  >(`/families/${familyId}`, payload);
  return data.data.family;
}

export async function deleteFamily(
  familyId: string,
  confirmName: string,
): Promise<void> {
  await api.delete(`/families/${familyId}`, { data: { confirmName } });
}

export async function getFamilyMembers(
  familyId: string,
): Promise<FamilyMember[]> {
  const { data } = await api.get<
    ApiSuccessResponse<{ items: FamilyMember[] }>
  >(`/families/${familyId}/members`);
  return data.data.items;
}

export async function removeFamilyMember(
  familyId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/families/${familyId}/members/${userId}`);
}

export async function leaveFamily(familyId: string): Promise<void> {
  await api.post(`/families/${familyId}/leave`);
}

export async function transferFamilyOwnership(
  familyId: string,
  userId: string,
): Promise<FamilyMember[]> {
  const { data } = await api.post<
    ApiSuccessResponse<{ members: FamilyMember[] }>
  >(`/families/${familyId}/transfer-ownership`, { userId });
  return data.data.members;
}
