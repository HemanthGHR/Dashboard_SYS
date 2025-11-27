import { NextResponse } from 'next/server';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export function successResponse<T>(
  data: T,
  meta?: ApiSuccessResponse<T>['meta'],
  status: number = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true as const,
      data,
      ...(meta && { meta }),
    },
    { status }
  );
}

export function errorResponse(
  code: string,
  message: string,
  status: number = 400,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  const response: ApiErrorResponse = {
    success: false as const,
    error: {
      code,
      message,
    },
  };
  
  if (details !== undefined) {
    response.error.details = details;
  }
  
  return NextResponse.json(response, { status });
}

// Common error responses
export const unauthorizedResponse = () =>
  errorResponse('UNAUTHORIZED', 'Authentication required', 401);

export const forbiddenResponse = () =>
  errorResponse('FORBIDDEN', 'Insufficient permissions', 403);

export const notFoundResponse = (resource: string = 'Resource') =>
  errorResponse('NOT_FOUND', `${resource} not found`, 404);

export const validationErrorResponse = (details: unknown) =>
  errorResponse('VALIDATION_ERROR', 'Invalid request data', 400, details);

export const internalErrorResponse = (message: string = 'An unexpected error occurred') =>
  errorResponse('INTERNAL_ERROR', message, 500);

export const conflictResponse = (message: string) =>
  errorResponse('CONFLICT', message, 409);
