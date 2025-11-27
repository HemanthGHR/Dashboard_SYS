import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/lib/api-response';
import { z } from 'zod';

const createReportSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  dashboardId: z.string().uuid('Invalid dashboard ID'),
  schedule: z.enum(['daily', 'weekly', 'monthly']),
  format: z.enum(['pdf', 'excel', 'csv']),
  recipients: z.array(z.string().email()).min(1, 'At least one recipient is required'),
  isActive: z.boolean().optional().default(true),
});

// GET /api/v1/reports - List all scheduled reports
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const reports = await prisma.scheduledReport.findMany({
      where: {
        tenantId: authResult.context.tenantId,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get dashboard names
    const dashboardIds = [...new Set(reports.map((r) => r.dashboardId))];
    const dashboards = await prisma.dashboard.findMany({
      where: { id: { in: dashboardIds } },
      select: { id: true, name: true },
    });
    const dashboardMap = new Map(dashboards.map((d) => [d.id, d.name]));

    return successResponse({
      reports: reports.map((r) => ({
        id: r.id,
        name: r.name,
        description: null,
        dashboardId: r.dashboardId,
        dashboardName: dashboardMap.get(r.dashboardId) || 'Unknown',
        schedule: r.schedule,
        format: r.format,
        recipients: r.recipients as string[],
        isActive: r.isActive,
        lastRunAt: r.lastRunAt?.toISOString() || null,
        nextRunAt: r.nextRunAt?.toISOString() || null,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch reports', 500);
  }
}

// POST /api/v1/reports - Create a new scheduled report
export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const validation = createReportSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(validation.error.flatten());
    }

    const { name, dashboardId, schedule, format, recipients, isActive } = validation.data;

    // Verify dashboard exists and belongs to tenant
    const dashboard = await prisma.dashboard.findFirst({
      where: {
        id: dashboardId,
        tenantId: authResult.context.tenantId,
      },
    });

    if (!dashboard) {
      return errorResponse('NOT_FOUND', 'Dashboard not found', 404);
    }

    // Calculate next run time based on schedule
    const now = new Date();
    let nextRunAt = new Date(now);
    nextRunAt.setHours(8, 0, 0, 0); // 8:00 AM

    if (nextRunAt <= now) {
      // If it's past 8 AM today, schedule for tomorrow
      nextRunAt.setDate(nextRunAt.getDate() + 1);
    }

    if (schedule === 'weekly') {
      // Next Monday
      const daysUntilMonday = (8 - nextRunAt.getDay()) % 7 || 7;
      nextRunAt.setDate(nextRunAt.getDate() + daysUntilMonday);
    } else if (schedule === 'monthly') {
      // First of next month
      nextRunAt.setMonth(nextRunAt.getMonth() + 1, 1);
    }

    const report = await prisma.scheduledReport.create({
      data: {
        tenantId: authResult.context.tenantId,
        dashboardId,
        name,
        schedule,
        format,
        recipients,
        isActive,
        nextRunAt,
      },
    });

    return successResponse(
      {
        report: {
          id: report.id,
          name: report.name,
          dashboardId: report.dashboardId,
          dashboardName: dashboard.name,
          schedule: report.schedule,
          format: report.format,
          recipients: report.recipients as string[],
          isActive: report.isActive,
          nextRunAt: report.nextRunAt?.toISOString(),
          createdAt: report.createdAt.toISOString(),
        },
      },
      undefined,
      201
    );
  } catch (error) {
    console.error('Error creating report:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to create report', 500);
  }
}
