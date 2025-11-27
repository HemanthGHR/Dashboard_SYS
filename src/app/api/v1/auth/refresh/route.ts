import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken, generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } from '@/lib/jwt';
import { refreshTokenSchema } from '@/lib/validations';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const validation = refreshTokenSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { refreshToken } = validation.data;

    // Verify the refresh token
    const payload = await verifyToken(refreshToken);
    if (!payload) {
      return errorResponse('INVALID_TOKEN', 'Invalid or expired refresh token', 401);
    }

    // Check if refresh token exists in database
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      return errorResponse('INVALID_TOKEN', 'Refresh token not found', 401);
    }

    // Check if token is expired
    if (storedToken.expiresAt < new Date()) {
      // Delete expired token
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      return errorResponse('TOKEN_EXPIRED', 'Refresh token has expired', 401);
    }

    // Check if user is still active
    if (!storedToken.user.isActive) {
      return errorResponse('ACCOUNT_DISABLED', 'Your account has been disabled', 401);
    }

    // Generate new tokens
    const tokenPayload = {
      userId: storedToken.user.id,
      tenantId: storedToken.user.tenantId,
      role: storedToken.user.role,
      email: storedToken.user.email,
    };

    const newAccessToken = await generateAccessToken(tokenPayload);
    const newRefreshToken = await generateRefreshToken(tokenPayload);

    // Rotate refresh token (delete old, create new)
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    await prisma.refreshToken.create({
      data: {
        userId: storedToken.user.id,
        token: newRefreshToken,
        expiresAt: getRefreshTokenExpiry(),
      },
    });

    return successResponse({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    return errorResponse('INTERNAL_ERROR', 'An error occurred during token refresh', 500);
  }
}
