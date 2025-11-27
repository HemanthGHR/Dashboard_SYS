import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { createDashboardSchema } from '@/lib/validations';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  validationErrorResponse,
  conflictResponse,
} from '@/lib/api-response';

// GET /api/v1/dashboards - List all dashboards
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    // Build where clause with tenant filter
    const where: {
      tenantId: string;
      OR?: Array<{ name?: { contains: string; mode: 'insensitive' }; description?: { contains: string; mode: 'insensitive' } }>;
    } = {
      tenantId: authResult.context.tenantId,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Validate sort field
    const validSortFields = ['name', 'createdAt', 'updatedAt'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'updatedAt';

    const [dashboards, total] = await Promise.all([
      prisma.dashboard.findMany({
        where,
        include: {
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: { widgets: true },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [actualSortBy]: sortOrder },
      }),
      prisma.dashboard.count({ where }),
    ]);

    return successResponse(
      {
        dashboards: dashboards.map((d: typeof dashboards[0]) => ({
          id: d.id,
          name: d.name,
          description: d.description,
          slug: d.slug,
          isPublic: d.isPublic,
          isTemplate: d.isTemplate,
          createdBy: d.createdBy,
          widgetCount: d._count.widgets,
          createdAt: d.createdAt.toISOString(),
          updatedAt: d.updatedAt.toISOString(),
        })),
      },
      {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      }
    );
  } catch (error) {
    console.error('Error fetching dashboards:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch dashboards', 500);
  }
}

// POST /api/v1/dashboards - Create a new dashboard
export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    // Check permission (admin or editor can create)
    if (!['admin', 'editor'].includes(authResult.context.role)) {
      return errorResponse('FORBIDDEN', 'Insufficient permissions to create dashboards', 403);
    }

    const body = await request.json();
    const validation = createDashboardSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { name, description, slug, isPublic, defaultLayout } = validation.data;

    // Check if slug is unique within tenant
    const existingDashboard = await prisma.dashboard.findUnique({
      where: {
        tenantId_slug: {
          tenantId: authResult.context.tenantId,
          slug,
        },
      },
    });

    if (existingDashboard) {
      return conflictResponse('A dashboard with this slug already exists');
    }

    // Check tenant dashboard limit
    const tenant = await prisma.tenant.findUnique({
      where: { id: authResult.context.tenantId },
      include: {
        _count: { select: { dashboards: true } },
      },
    });

    if (tenant && tenant._count.dashboards >= tenant.maxDashboards) {
      return errorResponse(
        'LIMIT_REACHED',
        `Maximum number of dashboards (${tenant.maxDashboards}) reached for your plan`,
        403
      );
    }

    // Create dashboard
    const dashboard = await prisma.dashboard.create({
      data: {
        tenantId: authResult.context.tenantId,
        createdById: authResult.context.userId,
        name,
        description,
        slug,
        isPublic: isPublic || false,
        defaultLayout: defaultLayout || null,
      },
    });

    // Log the creation
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'create',
        resource: 'dashboard',
        resourceId: dashboard.id,
        details: { name, slug },
      },
    });

    return successResponse(
      {
        dashboard: {
          id: dashboard.id,
          name: dashboard.name,
          description: dashboard.description,
          slug: dashboard.slug,
          isPublic: dashboard.isPublic,
          createdAt: dashboard.createdAt.toISOString(),
          updatedAt: dashboard.updatedAt.toISOString(),
        },
      },
      undefined,
      201
    );
  } catch (error) {
    console.error('Error creating dashboard:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to create dashboard', 500);
  }
}
