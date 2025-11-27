import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { updateDashboardSchema } from '@/lib/validations';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
  validationErrorResponse,
  conflictResponse,
} from '@/lib/api-response';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/v1/dashboards/[id] - Get a specific dashboard
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    // Find dashboard with tenant filter
    const dashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        widgets: {
          include: {
            dataset: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: [{ y: 'asc' }, { x: 'asc' }],
        },
      },
    });

    if (!dashboard) {
      return notFoundResponse('Dashboard');
    }

    // Get user's custom layout if exists
    const userLayout = await prisma.dashboardLayout.findUnique({
      where: {
        userId_dashboardId: {
          userId: authResult.context.userId,
          dashboardId: id,
        },
      },
    });

    return successResponse({
      dashboard: {
        id: dashboard.id,
        name: dashboard.name,
        description: dashboard.description,
        slug: dashboard.slug,
        isPublic: dashboard.isPublic,
        isTemplate: dashboard.isTemplate,
        defaultLayout: dashboard.defaultLayout,
        createdBy: dashboard.createdBy,
        widgets: dashboard.widgets.map((w: typeof dashboard.widgets[0]) => ({
          id: w.id,
          type: w.type,
          title: w.title,
          description: w.description,
          config: w.config,
          x: w.x,
          y: w.y,
          w: w.w,
          h: w.h,
          dataset: w.dataset,
        })),
        userLayout: userLayout?.layouts || null,
        createdAt: dashboard.createdAt.toISOString(),
        updatedAt: dashboard.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch dashboard', 500);
  }
}

// PUT /api/v1/dashboards/[id] - Update a dashboard
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Check permission
    if (!['admin', 'editor'].includes(authResult.context.role)) {
      return errorResponse('FORBIDDEN', 'Insufficient permissions', 403);
    }

    const { id } = await params;
    const body = await request.json();
    const validation = updateDashboardSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    // Find existing dashboard with tenant filter
    const existingDashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingDashboard) {
      return notFoundResponse('Dashboard');
    }

    const { name, description, slug, isPublic, defaultLayout } = validation.data;

    // If slug is changing, check uniqueness
    if (slug && slug !== existingDashboard.slug) {
      const slugExists = await prisma.dashboard.findFirst({
        where: {
          tenantId: authResult.context.tenantId,
          slug,
          id: { not: id },
        },
      });

      if (slugExists) {
        return conflictResponse('A dashboard with this slug already exists');
      }
    }

    // Update dashboard
    const dashboard = await prisma.dashboard.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(slug && { slug }),
        ...(isPublic !== undefined && { isPublic }),
        ...(defaultLayout !== undefined && { defaultLayout }),
      },
    });

    // Log the update
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'update',
        resource: 'dashboard',
        resourceId: dashboard.id,
        details: { changes: validation.data },
      },
    });

    return successResponse({
      dashboard: {
        id: dashboard.id,
        name: dashboard.name,
        description: dashboard.description,
        slug: dashboard.slug,
        isPublic: dashboard.isPublic,
        updatedAt: dashboard.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating dashboard:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to update dashboard', 500);
  }
}

// DELETE /api/v1/dashboards/[id] - Delete a dashboard
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Only admin can delete
    if (authResult.context.role !== 'admin') {
      return errorResponse('FORBIDDEN', 'Only administrators can delete dashboards', 403);
    }

    const { id } = await params;

    // Find existing dashboard with tenant filter
    const existingDashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingDashboard) {
      return notFoundResponse('Dashboard');
    }

    // Delete dashboard (cascades to widgets and layouts)
    await prisma.dashboard.delete({ where: { id } });

    // Log the deletion
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'delete',
        resource: 'dashboard',
        resourceId: id,
        details: { name: existingDashboard.name },
      },
    });

    return successResponse({ message: 'Dashboard deleted successfully' });
  } catch (error) {
    console.error('Error deleting dashboard:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to delete dashboard', 500);
  }
}
