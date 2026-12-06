import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { clearAccessToken, setAccessToken } from '@/lib/api/token-store';
import { ROUTES } from '@/lib/constants/routes';
import {
  loginUser,
  logoutUser,
  registerUser,
} from '@/services/auth/auth.service';
import { authKeys } from './query-keys';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginUser,
    meta: { skipGlobalErrorToast: true },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registerUser,
    meta: { skipGlobalErrorToast: true },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: logoutUser,
    onSettled: () => {
      clearAccessToken();
      queryClient.clear();
      toast.success('Signed out');
      router.replace(ROUTES.LOGIN);
    },
  });
}
