'use client';

import { useState, useEffect } from 'react';
import { Card, Title, Text, Metric, Grid, Flex, BadgeDelta, AreaChart, DonutChart, BarList } from '@tremor/react';
import { useDashboard } from '@/components/layout';

interface OverviewStats {
  totalRevenue: number;
  totalCustomers: number;
  totalTransactions: number;
  averageOrderValue: number;
  revenueGrowth: number;
  customerGrowth: number;
}

interface TimeSeriesData {
  date: string;
  revenue: number;
  transactions: number;
}

interface CategoryData {
  name: string;
  value: number;
}

export default function DashboardOverview() {
  const { user } = useDashboard();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        
        // Fetch sales analytics
        const salesResponse = await fetch('/api/v1/analytics/sales?groupBy=day', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (salesResponse.ok) {
          const salesData = await salesResponse.json();
          
          setStats({
            totalRevenue: salesData.data.summary.totalRevenue,
            totalCustomers: 0, // Will be fetched from customer analytics
            totalTransactions: salesData.data.summary.transactionCount,
            averageOrderValue: salesData.data.summary.averageOrderValue,
            revenueGrowth: salesData.data.growth?.percentage || 0,
            customerGrowth: 0,
          });

          setTimeSeries(
            salesData.data.timeSeries.map((item: { date: string; amount: number; count: number }) => ({
              date: item.date,
              revenue: item.amount,
              transactions: item.count,
            }))
          );

          setCategoryData(
            salesData.data.byCategory.map((item: { category: string; revenue: number }) => ({
              name: item.category,
              value: item.revenue,
            }))
          );
        }

        // Fetch customer analytics
        const customerResponse = await fetch('/api/v1/analytics/customers', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (customerResponse.ok) {
          const customerData = await customerResponse.json();
          setStats((prev) => prev ? {
            ...prev,
            totalCustomers: customerData.data.summary.totalCustomers,
            customerGrowth: 0, // Would need historical data to calculate
          } : null);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <Title>Welcome back, {user?.firstName}!</Title>
        <Text>Here&apos;s what&apos;s happening with your business today.</Text>
      </div>

      {/* KPI Cards */}
      <Grid numItemsSm={2} numItemsLg={4} className="gap-6">
        <Card decoration="top" decorationColor="blue">
          <Flex justifyContent="between" alignItems="center">
            <div>
              <Text>Total Revenue</Text>
              <Metric>${(stats?.totalRevenue || 0).toLocaleString()}</Metric>
            </div>
            {(stats?.revenueGrowth ?? 0) !== 0 && (
              <BadgeDelta deltaType={(stats?.revenueGrowth ?? 0) > 0 ? 'increase' : 'decrease'}>
                {Math.abs(stats?.revenueGrowth || 0).toFixed(1)}%
              </BadgeDelta>
            )}
          </Flex>
        </Card>

        <Card decoration="top" decorationColor="emerald">
          <Flex justifyContent="between" alignItems="center">
            <div>
              <Text>Total Customers</Text>
              <Metric>{(stats?.totalCustomers || 0).toLocaleString()}</Metric>
            </div>
            {(stats?.customerGrowth ?? 0) !== 0 && (
              <BadgeDelta deltaType={(stats?.customerGrowth ?? 0) > 0 ? 'increase' : 'decrease'}>
                {Math.abs(stats?.customerGrowth || 0).toFixed(1)}%
              </BadgeDelta>
            )}
          </Flex>
        </Card>

        <Card decoration="top" decorationColor="amber">
          <Text>Transactions</Text>
          <Metric>{(stats?.totalTransactions || 0).toLocaleString()}</Metric>
        </Card>

        <Card decoration="top" decorationColor="violet">
          <Text>Avg. Order Value</Text>
          <Metric>${(stats?.averageOrderValue || 0).toFixed(2)}</Metric>
        </Card>
      </Grid>

      {/* Charts */}
      <Grid numItemsLg={2} className="gap-6">
        <Card>
          <Title>Revenue Over Time</Title>
          <AreaChart
            className="mt-4 h-72"
            data={timeSeries}
            index="date"
            categories={['revenue']}
            colors={['blue']}
            valueFormatter={(value) => `$${value.toLocaleString()}`}
            showLegend={false}
            showAnimation
          />
        </Card>

        <Card>
          <Title>Revenue by Category</Title>
          <DonutChart
            className="mt-4 h-72"
            data={categoryData}
            category="value"
            index="name"
            valueFormatter={(value) => `$${value.toLocaleString()}`}
            colors={['blue', 'emerald', 'amber', 'rose', 'violet']}
            showAnimation
          />
        </Card>
      </Grid>

      {/* Category Breakdown */}
      <Card>
        <Title>Top Categories</Title>
        <BarList
          data={categoryData.slice(0, 5).map((item) => ({
            name: item.name,
            value: item.value,
          }))}
          className="mt-4"
          valueFormatter={(value: number) => `$${value.toLocaleString()}`}
        />
      </Card>
    </div>
  );
}
