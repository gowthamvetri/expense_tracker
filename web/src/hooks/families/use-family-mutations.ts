import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useOptionalFamilyContext } from '@/hooks/families/use-active-family';
import { CreateInvitationFormValues } from '@/schemas/families/family.schemas';
import {
  createFamily,
  deleteFamily,
  leaveFamily,
  removeFamilyMember,
  transferFamilyOwnership,
  updateFamily,
} from '@/services/families/family.service';
import {
  createInvitation,
  joinFamilyByCode,
  revokeInvitation,
} from '@/services/families/invitation.service';
import { familyKeys } from './query-keys';

export function useCreateFamily() {
  const queryClient = useQueryClient();
  const familyCtx = useOptionalFamilyContext();

  return useMutation({
    mutationFn: createFamily,
    onSuccess: (family) => {
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      familyCtx?.setActiveFamilyId(family.id);
      toast.success(`Family "${family.name}" created`);
    },
  });
}

export function useUpdateFamily(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name?: string; timezone?: string }) =>
      updateFamily(familyId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      queryClient.invalidateQueries({ queryKey: familyKeys.detail(familyId) });
      toast.success('Family updated');
    },
  });
}

export function useDeleteFamily(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (confirmName: string) => deleteFamily(familyId, confirmName),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['families', familyId] });
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      toast.success('Family deleted');
    },
  });
}

export function useJoinFamily() {
  const queryClient = useQueryClient();
  const familyCtx = useOptionalFamilyContext();

  return useMutation({
    mutationFn: joinFamilyByCode,
    onSuccess: (family) => {
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      familyCtx?.setActiveFamilyId(family.id);
      toast.success(`You're now a member of ${family.name}`);
    },
  });
}

export function useLeaveFamily(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => leaveFamily(familyId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['families', familyId] });
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      toast.success('You left the family');
    },
  });
}

export function useRemoveMember(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => removeFamilyMember(familyId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: familyKeys.members(familyId) });
      queryClient.invalidateQueries({ queryKey: familyKeys.detail(familyId) });
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      toast.success('Member removed');
    },
  });
}

export function useTransferOwnership(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => transferFamilyOwnership(familyId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: familyKeys.members(familyId) });
      queryClient.invalidateQueries({ queryKey: familyKeys.detail(familyId) });
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
      toast.success('Ownership transferred');
    },
  });
}

export function useCreateInvitation(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInvitationFormValues) =>
      createInvitation(familyId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: familyKeys.invitations(familyId),
      });
      toast.success('Invitation created');
    },
  });
}

export function useRevokeInvitation(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      revokeInvitation(familyId, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: familyKeys.invitations(familyId),
      });
      toast.success('Invitation revoked');
    },
  });
}
