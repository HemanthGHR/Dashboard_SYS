import { NextRequest, NextResponse } from 'next/server';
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

// GET /api/v1/datasets/[id]/data - Fetch data from a dataset with filtering
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 1000);
    const skip = (page - 1) * limit;
    const filters = searchParams.get('filters');
    const sortBy = searchParams.get('sortBy');
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    const dataset = await prisma.dataset.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
      include: {
        connection: true,
      },
    });

    if (!dataset) {
      return notFoundResponse('Dataset');
    }

    let parsedFilters: Record<string, unknown> = {};
    if (filters) {
      try {
        parsedFilters = JSON.parse(filters);
      } catch {
        return errorResponse('VALIDATION_ERROR', 'Invalid filters JSON', 400);
      }
    }

    // Build where clause from filters
    const whereClause: Record<string, unknown> = {
      tenantId: authResult.context.tenantId,
    };

    // Apply filters based on dataset source type
    if (dataset.sourceType === 'sales') {
      // Handle sales data filters
      if (parsedFilters.region) {
        whereClause.region = parsedFilters.region;
      }
      if (parsedFilters.category) {
        whereClause.category = parsedFilters.category;
      }
      if (parsedFilters.product) {
        whereClause.product = { contains: parsedFilters.product as string, mode: 'insensitive' };
      }
      if (parsedFilters.startDate) {
        whereClause.date = { ...((whereClause.date as Record<string, unknown>) || {}), gte: new Date(parsedFilters.startDate as string) };
      }
      if (parsedFilters.endDate) {
        whereClause.date = { ...((whereClause.date as Record<string, unknown>) || {}), lte: new Date(parsedFilters.endDate as string) };
      }

      const orderBy: Record<string, string> = {};
      if (sortBy && ['date', 'revenue', 'quantity', 'region', 'category'].includes(sortBy)) {
        orderBy[sortBy] = sortOrder === 'desc' ? 'desc' : 'asc';
      } else {
        orderBy.date = 'desc';
      }

      const [salesData, total] = await Promise.all([
        prisma.salesData.findMany({
          where: whereClause,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.salesData.count({ where: whereClause }),
      ]);

      return successResponse({
        data: salesData.map((item: typeof salesData[number]) => ({
          id: item.id,
          date: item.date.toISOString(),
          region: item.region,
          category: item.category,
          product: item.product,
          quantity: item.quantity,
          revenue: Number(item.revenue),
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        dataset: {
          id: dataset.id,
          name: dataset.name,
          sourceType: dataset.sourceType,
        },
      });
    } else if (dataset.sourceType === 'customer') {
      // Handle customer data filters
      if (parsedFilters.segment) {
        whereClause.segment = parsedFilters.segment;
      }
      if (parsedFilters.country) {
        whereClause.country = parsedFilters.country;
      }
      if (parsedFilters.name) {
        whereClause.name = { contains: parsedFilters.name as string, mode: 'insensitive' };
      }
      if (parsedFilters.email) {
        whereClause.email = { contains: parsedFilters.email as string, mode: 'insensitive' };
      }

      const orderBy: Record<string, string> = {};
      if (sortBy && ['name', 'email', 'segment', 'totalSpent', 'createdAt'].includes(sortBy)) {
        orderBy[sortBy] = sortOrder === 'desc' ? 'desc' : 'asc';
      } else {
        orderBy.createdAt = 'desc';
      }

      const [customerData, total] = await Promise.all([
        prisma.customerData.findMany({
          where: whereClause,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.customerData.count({ where: whereClause }),
      ]);

      return successResponse({
        data: customerData.map((item: typeof customerData[number]) => ({
          id: item.id,
          name: item.name,
          email: item.email,
          company: item.company,
          country: item.country,
          city: item.city,
          segment: item.segment,
          totalSpent: Number(item.totalSpent),
          orderCount: item.orderCount,
          createdAt: item.createdAt.toISOString(),
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        dataset: {
          id: dataset.id,
          name: dataset.name,
          sourceType: dataset.sourceType,
        },
      });
    } else {
      // For custom/external data sources, return dataset schema info
      return successResponse({
        data: [],
        message: 'External data source - implement custom data fetching',
        dataset: {
          id: dataset.id,
          name: dataset.name,
          sourceType: dataset.sourceType,
          sourceConfig: dataset.sourceConfig,
          schema: dataset.schema,
        },
      });
    }
  } catch (error) {
    console.error('Error fetching dataset data:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch dataset data', 500);
  }
}

// POST /api/v1/datasets/[id]/data - Insert data into a dataset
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
    const { records } = body;

    if (!Array.isArray(records) || records.length === 0) {
      return errorResponse('VALIDATION_ERROR', 'Records array is required', 400);
    }

    if (records.length > 1000) {
      return errorResponse('VALIDATION_ERROR', 'Maximum 1000 records per request', 400);
    }

    const dataset = await prisma.dataset.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dataset) {
      return notFoundResponse('Dataset');
    }

    let insertedCount = 0;

    if (dataset.sourceType === 'sales') {
      const salesRecords = records.map((record: Record<string, unknown>) => ({
        tenantId: authResult.context.tenantId,
        date: new Date(record.date as string),
        region: record.region as string,
        category: record.category as string,
        product: record.product as string,
        quantity: record.quantity as number,
        revenue: record.revenue as number,
      }));

      const result = await prisma.salesData.createMany({
        data: salesRecords,
        skipDuplicates: true,
      });
      insertedCount = result.count;
    } else if (dataset.sourceType === 'customer') {
      const customerRecords = records.map((record: Record<string, unknown>) => ({
        tenantId: authResult.context.tenantId,
        name: record.name as string,
        email: record.email as string,
        company: (record.company as string) || '',
        country: (record.country as string) || '',
        city: (record.city as string) || '',
        segment: record.segment as string,
        totalSpent: (record.totalSpent as number) || 0,
        orderCount: (record.orderCount as number) || 0,
      }));

      const result = await prisma.customerData.createMany({
        data: customerRecords,
        skipDuplicates: true,
      });
      insertedCount = result.count;
    } else {
      return errorResponse(
        'VALIDATION_ERROR',
        'Data insertion not supported for this dataset type',
        400
      );
    }

    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'data_insert',
        resource: 'dataset',
        resourceId: id,
        details: {
          recordsRequested: records.length,
          recordsInserted: insertedCount,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          message: 'Data inserted successfully',
          inserted: insertedCount,
          requested: records.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error inserting dataset data:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to insert data', 500);
  }
}
