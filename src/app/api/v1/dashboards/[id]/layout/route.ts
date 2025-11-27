import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
} from '@/lib/api-response';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/v1/dashboards/[id]/layout - Get layout for a dashboard
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const dashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dashboard) {
      return notFoundResponse('Dashboard');
    }

    // Try to get user-specific layout first
    const layout = await prisma.dashboardLayout.findUnique({
      where: {
        userId_dashboardId: {
          userId: authResult.context.userId,
          dashboardId: id,
        },
      },
    });

    // If no user layout, use dashboard's default layout
    return successResponse({
      layout: layout?.layouts || dashboard.defaultLayout || null,
      isDefault: !layout,
    });
  } catch (error) {
    console.error('Error fetching layout:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch layout', 500);
  }
}

// PUT /api/v1/dashboards/[id]/layout - Save layout for a dashboard
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;
    const body = await request.json();
    const { layout, setAsDefault = false } = body;

    if (!layout) {
      return errorResponse('VALIDATION_ERROR', 'Layout is required', 400);
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dashboard) {
      return notFoundResponse('Dashboard');
    }

    if (setAsDefault) {
      if (!['admin', 'editor'].includes(authResult.context.role)) {
        return errorResponse('FORBIDDEN', 'Only admins and editors can set default layout', 403);
      }

      // Update dashboard's default layout
      await prisma.dashboard.update({
        where: { id },
        data: { defaultLayout: layout },
      });
    }

    const savedLayout = await prisma.dashboardLayout.upsert({
      where: {
        userId_dashboardId: {
          userId: authResult.context.userId,
          dashboardId: id,
        },
      },
      update: { layouts: layout },
      create: {
        dashboardId: id,
        userId: authResult.context.userId,
        layouts: layout,
      },
    });

    return successResponse({
      message: 'Layout saved successfully',
      layout: savedLayout.layouts,
    });
  } catch (error) {
    console.error('Error saving layout:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to save layout', 500);
  }
}

// DELETE /api/v1/dashboards/[id]/layout - Reset to default layout
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const dashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dashboard) {
      return notFoundResponse('Dashboard');
    }

    await prisma.dashboardLayout.deleteMany({
      where: {
        dashboardId: id,
        userId: authResult.context.userId,
      },
    });

    return successResponse({ message: 'Layout reset to default' });
  } catch (error) {
    console.error('Error resetting layout:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to reset layout', 500);
  }
}
