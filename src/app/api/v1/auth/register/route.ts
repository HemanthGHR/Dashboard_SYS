import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { hashPassword, validatePasswordStrength } from '@/lib/password';
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } from '@/lib/jwt';
import { registerSchema } from '@/lib/validations';
import { successResponse, errorResponse, validationErrorResponse, conflictResponse } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { tenant, user } = validation.data;

    // Validate password strength
    const passwordValidation = validatePasswordStrength(user.password);
    if (!passwordValidation.valid) {
      return errorResponse('WEAK_PASSWORD', passwordValidation.message || 'Password is too weak', 400);
    }

    // Check if subdomain is already taken
    const existingTenant = await prisma.tenant.findFirst({
      where: {
        OR: [{ subdomain: tenant.subdomain }, { slug: tenant.slug }],
      },
    });

    if (existingTenant) {
      return conflictResponse('Subdomain or slug is already taken');
    }

    // Check if email is already used (across all tenants for simplicity)
    const existingUser = await prisma.user.findFirst({
      where: { email: user.email },
    });

    if (existingUser) {
      return conflictResponse('Email is already registered');
    }

    // Hash password
    const passwordHash = await hashPassword(user.password);

    // Create tenant and admin user in a transaction
    type TransactionClient = Prisma.TransactionClient;
    const result = await prisma.$transaction(async (tx: TransactionClient) => {
      // Create tenant
      const newTenant = await tx.tenant.create({
        data: {
          name: tenant.name,
          subdomain: tenant.subdomain,
          slug: tenant.slug,
          plan: 'free',
          maxUsers: 10,
          maxDashboards: 5,
        },
      });

      // Create admin user
      const newUser = await tx.user.create({
        data: {
          tenantId: newTenant.id,
          email: user.email,
          passwordHash,
          firstName: user.firstName,
          lastName: user.lastName,
          role: 'admin',
          isActive: true,
        },
      });

      return { tenant: newTenant, user: newUser };
    });

    // Generate tokens
    const tokenPayload = {
      userId: result.user.id,
      tenantId: result.tenant.id,
      role: result.user.role,
      email: result.user.email,
    };

    const accessToken = await generateAccessToken(tokenPayload);
    const refreshToken = await generateRefreshToken(tokenPayload);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        userId: result.user.id,
        token: refreshToken,
        expiresAt: getRefreshTokenExpiry(),
      },
    });

    // Log the registration
    await prisma.auditLog.create({
      data: {
        tenantId: result.tenant.id,
        userId: result.user.id,
        action: 'create',
        resource: 'tenant',
        resourceId: result.tenant.id,
        details: { event: 'registration' },
      },
    });

    return successResponse(
      {
        tenant: {
          id: result.tenant.id,
          name: result.tenant.name,
          subdomain: result.tenant.subdomain,
        },
        user: {
          id: result.user.id,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          role: result.user.role,
        },
        accessToken,
        refreshToken,
      },
      undefined,
      201
    );
  } catch (error) {
    console.error('Registration error:', error);
    return errorResponse('INTERNAL_ERROR', 'An error occurred during registration', 500);
  }
}
