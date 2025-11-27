import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  try {
    // Authenticate the request
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const { refreshToken } = body;

    if (refreshToken) {
      // Delete the specific refresh token
      await prisma.refreshToken.deleteMany({
        where: {
          token: refreshToken,
          userId: authResult.context.userId,
        },
      });
    } else {
      // Delete all refresh tokens for the user
      await prisma.refreshToken.deleteMany({
        where: { userId: authResult.context.userId },
      });
    }

    // Log the logout
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'logout',
        resource: 'user',
        resourceId: authResult.context.userId,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
      },
    });

    return successResponse({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    return errorResponse('INTERNAL_ERROR', 'An error occurred during logout', 500);
  }
}
