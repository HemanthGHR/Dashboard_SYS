import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth-middleware';
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
} from '@/lib/api-response';

// GET /api/v1/analytics/sales - Get sales analytics
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const region = searchParams.get('region');
    const category = searchParams.get('category');
    const groupBy = searchParams.get('groupBy') || 'day'; // day, week, month, year

    // Build where clause
    const whereClause: Record<string, unknown> = {
      tenantId: authResult.context.tenantId,
    };

    if (startDate) {
      whereClause.date = { ...((whereClause.date as Record<string, unknown>) || {}), gte: new Date(startDate) };
    }
    if (endDate) {
      whereClause.date = { ...((whereClause.date as Record<string, unknown>) || {}), lte: new Date(endDate) };
    }
    if (region) {
      whereClause.region = region;
    }
    if (category) {
      whereClause.category = category;
    }

    // Get overall summary
    const summary = await prisma.salesData.aggregate({
      where: whereClause,
      _sum: {
        revenue: true,
        quantity: true,
      },
      _avg: {
        revenue: true,
      },
      _count: {
        id: true,
      },
    });

    // Get sales by region
    const byRegion = await prisma.salesData.groupBy({
      by: ['region'],
      where: whereClause,
      _sum: {
        revenue: true,
        quantity: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          revenue: 'desc',
        },
      },
    });

    // Get sales by category
    const byCategory = await prisma.salesData.groupBy({
      by: ['category'],
      where: whereClause,
      _sum: {
        revenue: true,
        quantity: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          revenue: 'desc',
        },
      },
    });

    // Get top products
    const topProducts = await prisma.salesData.groupBy({
      by: ['product'],
      where: whereClause,
      _sum: {
        revenue: true,
        quantity: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          revenue: 'desc',
        },
      },
      take: 10,
    });

    // Get time series data based on groupBy
    let timeSeries: Array<{ date: string; revenue: number; quantity: number; count: number }> = [];
    
    // For time series, we'll fetch raw data and aggregate in memory
    // In production, this would use SQL DATE_TRUNC for better performance
    const rawSales = await prisma.salesData.findMany({
      where: whereClause,
      select: {
        date: true,
        revenue: true,
        quantity: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    const timeSeriesMap = new Map<string, { revenue: number; quantity: number; count: number }>();
    
    rawSales.forEach((sale: { date: Date; revenue: unknown; quantity: number }) => {
      let key: string;
      const date = new Date(sale.date);
      const saleRevenue = Number(sale.revenue) || 0;
      
      switch (groupBy) {
        case 'week':
          // Get ISO week start
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'year':
          key = String(date.getFullYear());
          break;
        default: // day
          key = date.toISOString().split('T')[0];
      }
      
      const existing = timeSeriesMap.get(key) || { revenue: 0, quantity: 0, count: 0 };
      existing.revenue += saleRevenue;
      existing.quantity += sale.quantity;
      existing.count += 1;
      timeSeriesMap.set(key, existing);
    });

    timeSeries = Array.from(timeSeriesMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: Math.round(data.revenue * 100) / 100,
        quantity: data.quantity,
        count: data.count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Calculate growth (comparing to previous period)
    const periodLength = timeSeries.length;
    let growth: { amount: number; percentage: number } | null = null;
    
    if (periodLength > 1) {
      const midPoint = Math.floor(periodLength / 2);
      const firstHalf = timeSeries.slice(0, midPoint);
      const secondHalf = timeSeries.slice(midPoint);
      
      const firstHalfTotal = firstHalf.reduce((sum, item) => sum + item.revenue, 0);
      const secondHalfTotal = secondHalf.reduce((sum, item) => sum + item.revenue, 0);
      
      const growthAmount = secondHalfTotal - firstHalfTotal;
      const growthPercentage = firstHalfTotal > 0 
        ? ((secondHalfTotal - firstHalfTotal) / firstHalfTotal) * 100 
        : 0;
      
      growth = {
        amount: Math.round(growthAmount * 100) / 100,
        percentage: Math.round(growthPercentage * 100) / 100,
      };
    }

    return successResponse({
      summary: {
        totalRevenue: Number(summary._sum.revenue) || 0,
        totalQuantity: summary._sum.quantity || 0,
        averageOrderValue: Math.round((Number(summary._avg.revenue) || 0) * 100) / 100,
        transactionCount: summary._count.id,
      },
      growth,
      byRegion: byRegion.map((item: typeof byRegion[number]) => ({
        region: item.region,
        revenue: Number(item._sum.revenue) || 0,
        quantity: item._sum.quantity || 0,
        transactions: item._count.id,
      })),
      byCategory: byCategory.map((item: typeof byCategory[number]) => ({
        category: item.category,
        revenue: Number(item._sum.revenue) || 0,
        quantity: item._sum.quantity || 0,
        transactions: item._count.id,
      })),
      topProducts: topProducts.map((item: typeof topProducts[number]) => ({
        product: item.product,
        revenue: Number(item._sum.revenue) || 0,
        quantity: item._sum.quantity || 0,
        transactions: item._count.id,
      })),
      timeSeries,
      filters: {
        startDate,
        endDate,
        region,
        category,
        groupBy,
      },
    });
  } catch (error) {
    console.error('Error fetching sales analytics:', error);
    return errorResponse('INTERNAL_ERROR', 'Failed to fetch analytics', 500);
  }
}
