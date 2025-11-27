import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    // Authenticate the request
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Get user with tenant info
    const user = await prisma.user.findUnique({
      where: { id: authResult.context.userId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            subdomain: true,
            logoUrl: true,
            primaryColor: true,
            secondaryColor: true,
            plan: true,
          },
        },
      },
    });

    if (!user) {
      return errorResponse('USER_NOT_FOUND', 'User not found', 404);
    }

    return successResponse({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        tenantId: user.tenantId,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
      tenant: user.tenant,
    });
  } catch (error) {
    console.error('Get me error:', error);
    return errorResponse('INTERNAL_ERROR', 'An error occurred', 500);
  }
}
