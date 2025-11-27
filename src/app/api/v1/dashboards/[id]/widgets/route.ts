import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
} from '@/lib/api-response';
import { createWidgetSchema } from '@/lib/validations';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/v1/dashboards/[id]/widgets - Get all widgets for a dashboard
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

    const widgets = await prisma.widget.findMany({
      where: { dashboardId: id },
      orderBy: { createdAt: 'asc' },
    });

    return successResponse({
      widgets: widgets.map((widget) => ({
        id: widget.id,
        type: widget.type,
        title: widget.title,
        description: widget.description,
        config: widget.config,
        position: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
        createdAt: widget.createdAt.toISOString(),
        updatedAt: widget.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Error fetching widgets:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch widgets', 500);
  }
}

// POST /api/v1/dashboards/[id]/widgets - Create a new widget
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    if (!['admin', 'editor'].includes(authResult.context.role)) {
      return errorResponse('FORBIDDEN', 'Insufficient permissions', 403);
    }

    const { id } = await params;
    const body = await request.json();
    const validation = createWidgetSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse(
        'VALIDATION_ERROR',
        validation.error.issues[0].message,
        400,
        validation.error.issues
      );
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

    const widget = await prisma.widget.create({
      data: {
        dashboardId: id,
        type: validation.data.type,
        title: validation.data.title,
        description: validation.data.description,
        config: validation.data.config || {},
        x: validation.data.x,
        y: validation.data.y,
        w: validation.data.w,
        h: validation.data.h,
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'create',
        resource: 'widget',
        resourceId: widget.id,
        details: { title: widget.title, dashboardId: id },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          widget: {
            id: widget.id,
            type: widget.type,
            title: widget.title,
            description: widget.description,
            config: widget.config,
            position: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
            createdAt: widget.createdAt.toISOString(),
            updatedAt: widget.updatedAt.toISOString(),
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating widget:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to create widget', 500);
  }
}
