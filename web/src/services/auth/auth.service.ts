import { api } from '@/lib/api/client';
import { ApiSuccessResponse } from '@/lib/api/types';
import { LoginFormValues, RegisterFormValues } from '@/schemas/auth/auth.schemas';
import { AuthResponse, User } from '@/types/auth/auth.types';

export async function loginUser(payload: LoginFormValues): Promise<AuthResponse> {
  const { data } = await api.post<ApiSuccessResponse<AuthResponse>>(
    '/auth/login',
    payload,
  );
  return data.data;
}

export async function registerUser(
  payload: RegisterFormValues,
): Promise<AuthResponse> {
  const { data } = await api.post<ApiSuccessResponse<AuthResponse>>(
    '/auth/register',
    payload,
  );
  return data.data;
}

export async function refreshSession(): Promise<{ accessToken: string }> {
  const { data } = await api.post<ApiSuccessResponse<{ accessToken: string }>>(
    '/auth/refresh',
    {},
    { headers: { 'Content-Type': 'application/json' } },
  );
  return data.data;
}

export async function logoutUser(): Promise<void> {
  await api.post('/auth/logout');
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get<ApiSuccessResponse<{ user: User }>>(
    '/auth/me',
  );
  return data.data.user;
}
