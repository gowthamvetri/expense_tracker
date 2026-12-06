import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '@/services/auth/auth.service';
import { authKeys } from './query-keys';

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: getCurrentUser,
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}
