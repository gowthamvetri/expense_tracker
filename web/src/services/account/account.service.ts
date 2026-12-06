import { api } from '@/lib/api/client';
import { ApiSuccessResponse } from '@/lib/api/types';
import {
  ChangePasswordFormValues,
  UpdateProfileFormValues,
} from '@/schemas/account/account.schemas';
import { User } from '@/types/auth/auth.types';

export async function updateProfile(
  payload: UpdateProfileFormValues,
): Promise<User> {
  const { data } = await api.patch<ApiSuccessResponse<{ user: User }>>(
    '/users/me',
    payload,
  );
  return data.data.user;
}

export async function changePassword(
  payload: ChangePasswordFormValues,
): Promise<void> {
  await api.patch('/users/me/password', payload);
}
