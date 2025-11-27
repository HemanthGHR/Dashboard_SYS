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

// GET /api/v1/datasets/[id] - Get a specific dataset
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const dataset = await prisma.dataset.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
      include: {
        connection: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    if (!dataset) {
      return notFoundResponse('Dataset');
    }

    return successResponse({
      dataset: {
        id: dataset.id,
        name: dataset.name,
        description: dataset.description,
        sourceType: dataset.sourceType,
        sourceConfig: dataset.sourceConfig,
        schema: dataset.schema,
        connection: dataset.connection,
        cacheEnabled: dataset.cacheEnabled,
        cacheDuration: dataset.cacheDuration,
        lastCachedAt: dataset.lastCachedAt?.toISOString() || null,
        createdAt: dataset.createdAt.toISOString(),
        updatedAt: dataset.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching dataset:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch dataset', 500);
  }
}

// DELETE /api/v1/datasets/[id] - Delete a dataset
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    if (authResult.context.role !== 'admin') {
      return errorResponse('FORBIDDEN', 'Only administrators can delete datasets', 403);
    }

    const { id } = await params;

    const dataset = await prisma.dataset.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dataset) {
      return notFoundResponse('Dataset');
    }

    await prisma.dataset.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'delete',
        resource: 'dataset',
        resourceId: id,
        details: { name: dataset.name },
      },
    });

    return successResponse({ message: 'Dataset deleted successfully' });
  } catch (error) {
    console.error('Error deleting dataset:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to delete dataset', 500);
  }
}
