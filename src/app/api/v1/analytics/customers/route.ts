import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
} from '@/lib/api-response';

// GET /api/v1/analytics/customers - Get customer analytics
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const segment = searchParams.get('segment');
    const country = searchParams.get('country');

    // Build where clause
    const whereClause: Record<string, unknown> = {
      tenantId: authResult.context.tenantId,
    };

    if (segment) {
      whereClause.segment = segment;
    }
    if (country) {
      whereClause.country = country;
    }

    // Get overall summary
    const summary = await prisma.customerData.aggregate({
      where: whereClause,
      _sum: {
        totalSpent: true,
        orderCount: true,
      },
      _avg: {
        totalSpent: true,
        orderCount: true,
      },
      _count: {
        id: true,
      },
    });

    // Get customers by segment
    const bySegment = await prisma.customerData.groupBy({
      by: ['segment'],
      where: whereClause,
      _sum: {
        totalSpent: true,
        orderCount: true,
      },
      _avg: {
        totalSpent: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          totalSpent: 'desc',
        },
      },
    });

    // Get customers by country
    const byCountry = await prisma.customerData.groupBy({
      by: ['country'],
      where: whereClause,
      _count: {
        id: true,
      },
      _sum: {
        totalSpent: true,
      },
    });

    // Get top customers by total spent
    const topCustomers = await prisma.customerData.findMany({
      where: whereClause,
      orderBy: {
        totalSpent: 'desc',
      },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        segment: true,
        country: true,
        totalSpent: true,
        orderCount: true,
        createdAt: true,
      },
    });

    // Get new customers over time (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const newCustomers = await prisma.customerData.findMany({
      where: {
        ...whereClause,
        createdAt: {
          gte: twelveMonthsAgo,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Aggregate new customers by month
    const customersByMonth = new Map<string, number>();
    newCustomers.forEach((customer: { createdAt: Date }) => {
      const key = `${customer.createdAt.getFullYear()}-${String(customer.createdAt.getMonth() + 1).padStart(2, '0')}`;
      customersByMonth.set(key, (customersByMonth.get(key) || 0) + 1);
    });

    const monthlyAcquisition = Array.from(customersByMonth.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Calculate segment distribution percentages
    const totalCustomers = summary._count.id;
    const segmentDistribution = bySegment.map((item: typeof bySegment[number]) => ({
      segment: item.segment,
      count: item._count.id,
      percentage: totalCustomers > 0 ? Math.round((item._count.id / totalCustomers) * 10000) / 100 : 0,
      totalValue: Number(item._sum.totalSpent) || 0,
      averageValue: Math.round((Number(item._avg.totalSpent) || 0) * 100) / 100,
      totalOrders: item._sum.orderCount || 0,
    }));

    // Calculate country distribution
    const countryDistribution = byCountry.map((item: typeof byCountry[number]) => ({
      country: item.country,
      count: item._count.id,
      percentage: totalCustomers > 0 ? Math.round((item._count.id / totalCustomers) * 10000) / 100 : 0,
      totalValue: Number(item._sum.totalSpent) || 0,
    }));

    return successResponse({
      summary: {
        totalCustomers: summary._count.id,
        totalSpent: Number(summary._sum.totalSpent) || 0,
        averageSpent: Math.round((Number(summary._avg.totalSpent) || 0) * 100) / 100,
        totalOrders: summary._sum.orderCount || 0,
        averageOrders: Math.round((summary._avg.orderCount || 0) * 100) / 100,
      },
      segmentDistribution,
      countryDistribution,
      topCustomers: topCustomers.map((customer: typeof topCustomers[number]) => ({
        id: customer.id,
        name: customer.name,
        email: customer.email,
        segment: customer.segment,
        country: customer.country,
        totalSpent: Number(customer.totalSpent),
        orderCount: customer.orderCount,
        customerSince: customer.createdAt.toISOString(),
      })),
      monthlyAcquisition,
      filters: {
        segment,
        country,
      },
    });
  } catch (error) {
    console.error('Error fetching customer analytics:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch analytics', 500);
  }
}
