import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import { createDatasetSchema } from '@/lib/validations';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/lib/api-response';

// GET /api/v1/datasets - List all datasets
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);

    const [datasets, total] = await Promise.all([
      prisma.dataset.findMany({
        where: { tenantId: authResult.context.tenantId },
        include: {
          connection: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          _count: {
            select: { widgets: true },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.dataset.count({ where: { tenantId: authResult.context.tenantId } }),
    ]);

    return successResponse(
      {
        datasets: datasets.map((d: typeof datasets[0]) => ({
          id: d.id,
          name: d.name,
          description: d.description,
          sourceType: d.sourceType,
          connection: d.connection,
          widgetCount: d._count.widgets,
          cacheEnabled: d.cacheEnabled,
          cacheDuration: d.cacheDuration,
          lastCachedAt: d.lastCachedAt?.toISOString() || null,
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
    console.error('Error fetching datasets:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch datasets', 500);
  }
}

// POST /api/v1/datasets - Create a new dataset
export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    if (!['admin', 'editor'].includes(authResult.context.role)) {
      return errorResponse('FORBIDDEN', 'Insufficient permissions', 403);
    }

    const body = await request.json();
    const validation = createDatasetSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { name, description, connectionId, sourceType, sourceConfig, schema, cacheEnabled, cacheDuration } =
      validation.data;

    // Verify connection belongs to tenant if provided
    if (connectionId) {
      const connection = await prisma.dataConnection.findFirst({
        where: {
          id: connectionId,
          tenantId: authResult.context.tenantId,
        },
      });

      if (!connection) {
        return errorResponse('NOT_FOUND', 'Data connection not found', 404);
      }
    }

    const dataset = await prisma.dataset.create({
      data: {
        tenantId: authResult.context.tenantId,
        connectionId,
        name,
        description,
        sourceType,
        sourceConfig,
        schema,
        cacheEnabled,
        cacheDuration,
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'create',
        resource: 'dataset',
        resourceId: dataset.id,
        details: { name, sourceType },
      },
    });

    return successResponse(
      {
        dataset: {
          id: dataset.id,
          name: dataset.name,
          description: dataset.description,
          sourceType: dataset.sourceType,
          createdAt: dataset.createdAt.toISOString(),
        },
      },
      undefined,
      201
    );
  } catch (error) {
    console.error('Error creating dataset:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to create dataset', 500);
  }
}
