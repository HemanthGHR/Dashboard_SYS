import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, TokenPayload } from './jwt';

export interface AuthContext {
  userId: string;
  tenantId: string;
  role: string;
  email: string;
}

export type AuthResult =
  | { success: true; context: AuthContext }
  | { success: false; error: string };

export async function authenticateRequest(request: NextRequest): Promise<AuthResult> {
  const authHeader = request.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, error: 'Missing or invalid authorization header' };
  }

  const token = authHeader.substring(7);

  try {
    const payload = await verifyToken(token);

    if (!payload) {
      return { success: false, error: 'Invalid or expired token' };
    }

    return {
      success: true,
      context: {
        userId: payload.userId,
        tenantId: payload.tenantId,
        role: payload.role,
        email: payload.email,
      },
    };
  } catch (error) {
    return { success: false, error: 'Invalid or expired token' };
  }
}

export function requireAuth(
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    const authResult = await authenticateRequest(request);

    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: authResult.error,
          },
        },
        { status: 401 }
      );
    }

    return handler(request, authResult.context);
  };
}

export function requireRole(roles: string[]) {
  return (
    handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>
  ) => {
    return requireAuth(async (request, context) => {
      if (!roles.includes(context.role)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Insufficient permissions',
            },
          },
          { status: 403 }
        );
      }

      return handler(request, context);
    });
  };
}

// Helper to extract auth context without throwing
export async function getAuthContext(request: NextRequest): Promise<AuthContext | null> {
  const result = await authenticateRequest(request);
  return result.success ? result.context : null;
}
