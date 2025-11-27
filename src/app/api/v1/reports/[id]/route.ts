import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
} from '@/lib/api-response';
import { z } from 'zod';

const updateReportSchema = z.object({
  name: z.string().min(1).optional(),
  schedule: z.enum(['daily', 'weekly', 'monthly']).optional(),
  format: z.enum(['pdf', 'excel', 'csv']).optional(),
  recipients: z.array(z.string().email()).optional(),
  isActive: z.boolean().optional(),
});

// GET /api/v1/reports/:id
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

    const report = await prisma.scheduledReport.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!report) {
      return notFoundResponse('Report');
    }

    const dashboard = await prisma.dashboard.findUnique({
      where: { id: report.dashboardId },
      select: { name: true },
    });

    return successResponse({
      report: {
        id: report.id,
        name: report.name,
        dashboardId: report.dashboardId,
        dashboardName: dashboard?.name || 'Unknown',
        schedule: report.schedule,
        format: report.format,
        recipients: report.recipients as string[],
        isActive: report.isActive,
        lastRunAt: report.lastRunAt?.toISOString() || null,
        nextRunAt: report.nextRunAt?.toISOString() || null,
        createdAt: report.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching report:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch report', 500);
  }
}

// PATCH /api/v1/reports/:id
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

    const body = await request.json();
    const validation = updateReportSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid request data', 400);
    }

    // Check report exists
    const existingReport = await prisma.scheduledReport.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingReport) {
      return notFoundResponse('Report');
    }

    const report = await prisma.scheduledReport.update({
      where: { id },
      data: validation.data,
    });

    return successResponse({
      report: {
        id: report.id,
        name: report.name,
        schedule: report.schedule,
        format: report.format,
        recipients: report.recipients as string[],
        isActive: report.isActive,
        updatedAt: report.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating report:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to update report', 500);
  }
}

// DELETE /api/v1/reports/:id
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const existingReport = await prisma.scheduledReport.findFirst({
      where: {
        id,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!existingReport) {
      return notFoundResponse('Report');
    }

    await prisma.scheduledReport.delete({
      where: { id },
    });

    return successResponse({ message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Error deleting report:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to delete report', 500);
  }
}
