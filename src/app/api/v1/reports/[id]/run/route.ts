import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
} from '@/lib/api-response';

// POST /api/v1/reports/:id/run - Manually trigger a report
export async function POST(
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

    // In a real implementation, this would trigger the report generation job
    // For now, we just update the lastRunAt timestamp
    await prisma.scheduledReport.update({
      where: { id },
      data: {
        lastRunAt: new Date(),
      },
    });

    // Log the manual run
    await prisma.auditLog.create({
      data: {
        tenantId: authResult.context.tenantId,
        userId: authResult.context.userId,
        action: 'run',
        resource: 'scheduled_report',
        resourceId: id,
        details: { triggeredManually: true },
      },
    });

    return successResponse({
      message: 'Report execution started',
      reportId: id,
    });
  } catch (error) {
    console.error('Error running report:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to run report', 500);
  }
}
