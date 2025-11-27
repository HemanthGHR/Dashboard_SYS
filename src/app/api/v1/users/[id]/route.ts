import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { updateUserSchema } from '@/lib/validations';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  validationErrorResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/lib/api-response';

// GET /api/v1/users/:id - Get user details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const user = await prisma.user.findFirst({
      where: {
        id,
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
    });

    if (!user) {
      return notFoundResponse('User');
    }

    return successResponse({ user });
  } catch (error) {
    console.error('Error fetching user:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch user', 500);
  }
}

// PATCH /api/v1/users/:id - Update user
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    // Only admins can update other users
    if (authResult.context.role !== 'admin' && authResult.context.userId !== id) {
      return forbiddenResponse();
    }

    const body = await request.json();
    const validation = updateUserSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    // Check user exists in tenant
    const existingUser = await prisma.user.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingUser) {
      return notFoundResponse('User');
    }

    // Non-admins can only update their own profile (not role or isActive)
    const updateData: { firstName?: string; lastName?: string; role?: string; isActive?: boolean } = {};
    
    if (validation.data.firstName !== undefined) {
      updateData.firstName = validation.data.firstName;
    }
    if (validation.data.lastName !== undefined) {
      updateData.lastName = validation.data.lastName;
    }
    
    // Only admins can update role and isActive
    if (authResult.context.role === 'admin') {
      if (validation.data.role !== undefined) {
        updateData.role = validation.data.role;
      }
      if (validation.data.isActive !== undefined) {
        updateData.isActive = validation.data.isActive;
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return successResponse({ user });
  } catch (error) {
    console.error('Error updating user:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to update user', 500);
  }
}

// DELETE /api/v1/users/:id - Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Only admins can delete users
    if (authResult.context.role !== 'admin') {
      return forbiddenResponse();
    }

    const { id } = await params;

    // Cannot delete yourself
    if (id === authResult.context.userId) {
      return errorResponse('INVALID_OPERATION', 'Cannot delete your own account', 400);
    }

    // Check user exists in tenant
    const existingUser = await prisma.user.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingUser) {
      return notFoundResponse('User');
    }

    await prisma.user.delete({
      where: { id },
    });

    // Log the deletion
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'delete',
        resource: 'user',
        resourceId: id,
        details: { email: existingUser.email },
      },
    });

    return successResponse({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to delete user', 500);
  }
}
