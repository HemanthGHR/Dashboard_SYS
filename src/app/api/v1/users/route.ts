import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { createUserSchema, updateUserSchema } from '@/lib/validations';
import { hashPassword } from '@/lib/password';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  validationErrorResponse,
  forbiddenResponse,
} from '@/lib/api-response';

// GET /api/v1/users - List all users in tenant
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Only admins can list users
    if (authResult.context.role !== 'admin') {
      return forbiddenResponse();
    }

    const users = await prisma.user.findMany({
      where: {
        tenantId: authResult.context.tenantId,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch users', 500);
  }
}

// POST /api/v1/users - Create a new user (invite)
export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Only admins can create users
    if (authResult.context.role !== 'admin') {
      return forbiddenResponse();
    }

    const body = await request.json();
    const validation = createUserSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { email, password, firstName, lastName, role } = validation.data;

    // Check if user already exists in tenant
    const existingUser = await prisma.user.findUnique({
      where: {
        tenantId_email: {
          tenantId: authResult.context.tenantId,
          email,
        },
      },
    });

    if (existingUser) {
      return errorResponse('CONFLICT', 'A user with this email already exists', 409);
    }

    // Check tenant user limit
    const tenant = await prisma.tenant.findUnique({
      where: { id: authResult.context.tenantId },
      include: {
        _count: { select: { users: true } },
      },
    });

    if (tenant && tenant._count.users >= tenant.maxUsers) {
      return errorResponse(
        'LIMIT_REACHED',
        `Maximum number of users (${tenant.maxUsers}) reached for your plan`,
        403
      );
    }

    // Hash password and create user
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        tenantId: authResult.context.tenantId,
        email,
        passwordHash,
        firstName,
        lastName,
        role: role || 'viewer',
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Log the creation
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'create',
        resource: 'user',
        resourceId: user.id,
        details: { email, role },
      },
    });

    return successResponse({ user }, undefined, 201);
  } catch (error) {
    console.error('Error creating user:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to create user', 500);
  }
}
