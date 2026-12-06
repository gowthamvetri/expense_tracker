import { useQuery } from '@tanstack/react-query';
import {
  getFamilies,
  getFamily,
  getFamilyMembers,
} from '@/services/families/family.service';
import { getInvitations } from '@/services/families/invitation.service';
import { familyKeys } from './query-keys';

export function useFamilies(enabled = true) {
  return useQuery({
    queryKey: familyKeys.all,
    queryFn: getFamilies,
    enabled,
  });
}

export function useFamily(familyId: string) {
  return useQuery({
    queryKey: familyKeys.detail(familyId),
    queryFn: () => getFamily(familyId),
    enabled: Boolean(familyId),
  });
}

export function useMembers(familyId: string) {
  return useQuery({
    queryKey: familyKeys.members(familyId),
    queryFn: () => getFamilyMembers(familyId),
    enabled: Boolean(familyId),
  });
}

export function useInvitations(familyId: string, enabled = true) {
  return useQuery({
    queryKey: familyKeys.invitations(familyId),
    queryFn: () => getInvitations(familyId),
    enabled: Boolean(familyId) && enabled,
  });
}
