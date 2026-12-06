import { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { api } from './client';
import { normalizeError } from './api-error';
import { clearAccessToken, getAccessToken, setAccessToken } from './token-store';
import { ApiSuccessResponse } from './types';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string> | null = null;
let onAuthFailureCallback: (() => void) | null = null;
let onFamilyAccessLostCallback: (() => void) | null = null;
let interceptorsInstalled = false;

export function registerApiCallbacks(callbacks: {
  onAuthFailure?: () => void;
  onFamilyAccessLost?: () => void;
}): void {
  if (callbacks.onAuthFailure) {
    onAuthFailureCallback = callbacks.onAuthFailure;
  }
  if (callbacks.onFamilyAccessLost) {
    onFamilyAccessLostCallback = callbacks.onFamilyAccessLost;
  }
}

async function performSingleFlightRefresh(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<ApiSuccessResponse<{ accessToken: string }>>(
        '/auth/refresh',
        {},
        { headers: { 'Content-Type': 'application/json' } },
      )
      .then((res) => {
        const token = res.data.data.accessToken;
        setAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export function setupApiInterceptors(): void {
  if (interceptorsInstalled) return;
  interceptorsInstalled = true;

  api.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalConfig = error.config as RetryConfig | undefined;
      const status = error.response?.status;
      const url = originalConfig?.url ?? '';

      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/register') ||
        url.includes('/auth/refresh');

      if (
        status === 401 &&
        originalConfig &&
        !originalConfig._retry &&
        !isAuthEndpoint
      ) {
        originalConfig._retry = true;
        try {
          const newToken = await performSingleFlightRefresh();
          originalConfig.headers.Authorization = `Bearer ${newToken}`;
          return api(originalConfig);
        } catch (refreshErr) {
          clearAccessToken();
          onAuthFailureCallback?.();
          return Promise.reject(normalizeError(refreshErr));
        }
      }

      const normalized = normalizeError(error);
      if (
        (normalized.status === 404 &&
          normalized.code === 'FAMILY_NOT_FOUND') ||
        (normalized.status === 403 &&
          normalized.code === 'FAMILY_ACCESS_DENIED')
      ) {
        onFamilyAccessLostCallback?.();
      }

      return Promise.reject(normalized);
    },
  );
}
