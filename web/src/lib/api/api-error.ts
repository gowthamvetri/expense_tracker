import axios from 'axios';
import { ApiErrorDetail, ApiErrorPayload } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: ApiErrorDetail[],
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function normalizeError(err: unknown): ApiError {
  if (err instanceof ApiError) {
    return err;
  }

  if (axios.isAxiosError(err)) {
    const status = err.response?.status ?? 0;
    const data = err.response?.data as ApiErrorPayload | undefined;

    if (data?.error) {
      return new ApiError(
        status,
        data.error.code,
        data.error.message,
        data.error.details,
        data.error.requestId,
      );
    }

    if (!err.response) {
      return new ApiError(
        0,
        'NETWORK_ERROR',
        'Network error. Please check your connection and try again.',
      );
    }

    return new ApiError(status, 'INTERNAL_ERROR', err.message || 'Request failed');
  }

  if (err instanceof Error) {
    return new ApiError(0, 'INTERNAL_ERROR', err.message);
  }

  return new ApiError(0, 'INTERNAL_ERROR', 'An unexpected error occurred');
}

export function isClientError(err: unknown): boolean {
  const apiErr = normalizeError(err);
  return apiErr.status >= 400 && apiErr.status < 500;
}

export function getErrorMessage(err: unknown): string {
  return normalizeError(err).message;
}
