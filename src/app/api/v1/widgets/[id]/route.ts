import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { updateWidgetSchema } from '@/lib/validations';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
  validationErrorResponse,
} from '@/lib/api-response';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/v1/widgets/[id] - Get a specific widget
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    // Find widget and verify tenant access through dashboard
    const widget = await prisma.widget.findUnique({
      where: { id },
      include: {
        dashboard: {
          select: {
            tenantId: true,
          },
        },
        dataset: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!widget || widget.dashboard.tenantId !== authResult.context.tenantId) {
      return notFoundResponse('Widget');
    }

    return successResponse({
      widget: {
        id: widget.id,
        type: widget.type,
        title: widget.title,
        description: widget.description,
        config: widget.config,
        x: widget.x,
        y: widget.y,
        w: widget.w,
        h: widget.h,
        dataset: widget.dataset,
        dashboardId: widget.dashboardId,
        createdAt: widget.createdAt.toISOString(),
        updatedAt: widget.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching widget:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch widget', 500);
  }
}

// PUT /api/v1/widgets/[id] - Update a widget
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
    const validation = updateWidgetSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    // Find widget and verify tenant access
    const existingWidget = await prisma.widget.findUnique({
      where: { id },
      include: {
        dashboard: {
          select: {
            tenantId: true,
          },
        },
      },
    });

    if (!existingWidget || existingWidget.dashboard.tenantId !== authResult.context.tenantId) {
      return notFoundResponse('Widget');
    }

    const { title, description, config, datasetId, x, y, w, h } = validation.data;

    // If datasetId provided, verify it belongs to tenant
    if (datasetId) {
      const dataset = await prisma.dataset.findFirst({
        where: {
          id: datasetId,
          tenantId: authResult.context.tenantId,
        },
      });

      if (!dataset) {
        return notFoundResponse('Dataset');
      }
    }

    // Update widget
    const widget = await prisma.widget.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(config && { config }),
        ...(datasetId !== undefined && { datasetId }),
        ...(x !== undefined && { x }),
        ...(y !== undefined && { y }),
        ...(w !== undefined && { w }),
        ...(h !== undefined && { h }),
      },
    });

    // Log the update
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'update',
        resource: 'widget',
        resourceId: widget.id,
        details: { changes: validation.data },
      },
    });

    return successResponse({
      widget: {
        id: widget.id,
        title: widget.title,
        description: widget.description,
        config: widget.config,
        x: widget.x,
        y: widget.y,
        w: widget.w,
        h: widget.h,
        updatedAt: widget.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating widget:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to update widget', 500);
  }
}

// DELETE /api/v1/widgets/[id] - Delete a widget
export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Find widget and verify tenant access
    const existingWidget = await prisma.widget.findUnique({
      where: { id },
      include: {
        dashboard: {
          select: {
            tenantId: true,
          },
        },
      },
    });

    if (!existingWidget || existingWidget.dashboard.tenantId !== authResult.context.tenantId) {
      return notFoundResponse('Widget');
    }

    // Delete widget
    await prisma.widget.delete({ where: { id } });

    // Log the deletion
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'delete',
        resource: 'widget',
        resourceId: id,
        details: { title: existingWidget.title },
      },
    });

    return successResponse({ message: 'Widget deleted successfully' });
  } catch (error) {
    console.error('Error deleting widget:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to delete widget', 500);
  }
}
