'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  Title,
  Text,
  Metric,
  Flex,
  Grid,
  AreaChart,
  DonutChart,
  BarList,
  BadgeDelta,
  DateRangePicker,
  DateRangePickerValue,
  Select,
  SelectItem,
} from '@tremor/react';
import { subDays, format } from 'date-fns';

interface SalesAnalytics {
  summary: {
    totalRevenue: number;
    transactionCount: number;
    averageOrderValue: number;
    uniqueProducts: number;
  };
  growth: {
    percentage: number;
    previousRevenue: number;
    currentRevenue: number;
  };
  timeSeries: Array<{
    date: string;
    amount: number;
    count: number;
  }>;
  byCategory: Array<{
    category: string;
    revenue: number;
    percentage: number;
  }>;
  byRegion: Array<{
    region: string;
    revenue: number;
    percentage: number;
  }>;
  topProducts: Array<{
    product: string;
    revenue: number;
    quantity: number;
  }>;
}

interface CustomerAnalytics {
  summary: {
    totalCustomers: number;
    totalSpent: number;
    averageSpent: number;
    averageOrders: number;
  };
  bySegment: Array<{
    segment: string;
    count: number;
    totalSpent: number;
    percentage: number;
  }>;
  byCountry: Array<{
    country: string;
    count: number;
    totalSpent: number;
  }>;
  topCustomers: Array<{
    id: string;
    name: string;
    company: string | null;
    totalSpent: number;
    orderCount: number;
  }>;
}

export default function AnalyticsPage() {
  const [salesData, setSalesData] = useState<SalesAnalytics | null>(null);
  const [customerData, setCustomerData] = useState<CustomerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRangePickerValue>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [activeTab, setActiveTab] = useState<'sales' | 'customers'>('sales');

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, region, category]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const params = new URLSearchParams();
      
      if (dateRange.from) {
        params.append('startDate', dateRange.from.toISOString());
      }
      if (dateRange.to) {
        params.append('endDate', dateRange.to.toISOString());
      }
      if (region && region !== 'all') {
        params.append('region', region);
      }
      if (category && category !== 'all') {
        params.append('category', category);
      }

      const [salesResponse, customerResponse] = await Promise.all([
        fetch(`/api/v1/analytics/sales?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/v1/analytics/customers', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (salesResponse.ok) {
        const data = await salesResponse.json();
        setSalesData(data.data);
      }

      if (customerResponse.ok) {
        const data = await customerResponse.json();
        setCustomerData(data.data);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Title>Analytics</Title>
        <Text>Comprehensive view of your business performance</Text>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Date Range
            </label>
            <DateRangePicker
              value={dateRange}
              onValueChange={setDateRange}
              enableSelect={true}
              className="max-w-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Region
            </label>
            <Select value={region} onValueChange={setRegion}>
              <SelectItem value="all">All Regions</SelectItem>
              <SelectItem value="North">North</SelectItem>
              <SelectItem value="South">South</SelectItem>
              <SelectItem value="East">East</SelectItem>
              <SelectItem value="West">West</SelectItem>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category
            </label>
            <Select value={category} onValueChange={setCategory}>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="Electronics">Electronics</SelectItem>
              <SelectItem value="Clothing">Clothing</SelectItem>
              <SelectItem value="Food">Food</SelectItem>
              <SelectItem value="Books">Books</SelectItem>
              <SelectItem value="Home">Home</SelectItem>
            </Select>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('sales')}
            className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${
              activeTab === 'sales'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}
          >
            Sales Analytics
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${
              activeTab === 'customers'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}
          >
            Customer Analytics
          </button>
        </nav>
      </div>

      {/* Sales Analytics */}
      {activeTab === 'sales' && salesData && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <Grid numItemsSm={2} numItemsLg={4} className="gap-6">
            <Card decoration="top" decorationColor="blue">
              <Flex justifyContent="between" alignItems="center">
                <div>
                  <Text>Total Revenue</Text>
                  <Metric>${salesData.summary.totalRevenue.toLocaleString()}</Metric>
                </div>
                {salesData.growth && (
                  <BadgeDelta
                    deltaType={salesData.growth.percentage >= 0 ? 'increase' : 'decrease'}
                  >
                    {Math.abs(salesData.growth.percentage).toFixed(1)}%
                  </BadgeDelta>
                )}
              </Flex>
            </Card>

            <Card decoration="top" decorationColor="emerald">
              <Text>Transactions</Text>
              <Metric>{salesData.summary.transactionCount.toLocaleString()}</Metric>
            </Card>

            <Card decoration="top" decorationColor="amber">
              <Text>Avg. Order Value</Text>
              <Metric>${salesData.summary.averageOrderValue.toFixed(2)}</Metric>
            </Card>

            <Card decoration="top" decorationColor="violet">
              <Text>Products Sold</Text>
              <Metric>{salesData.summary.uniqueProducts}</Metric>
            </Card>
          </Grid>

          {/* Charts */}
          <Grid numItemsLg={2} className="gap-6">
            <Card>
              <Title>Revenue Over Time</Title>
              <AreaChart
                className="mt-4 h-72"
                data={salesData.timeSeries.map((item) => ({
                  date: format(new Date(item.date), 'MMM dd'),
                  Revenue: item.amount,
                  Transactions: item.count,
                }))}
                index="date"
                categories={['Revenue']}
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
                data={salesData.byCategory.map((item) => ({
                  name: item.category,
                  value: item.revenue,
                }))}
                category="value"
                index="name"
                valueFormatter={(value) => `$${value.toLocaleString()}`}
                colors={['blue', 'cyan', 'indigo', 'violet', 'fuchsia']}
                showAnimation
              />
            </Card>
          </Grid>

          {/* Tables */}
          <Grid numItemsLg={2} className="gap-6">
            <Card>
              <Title>Revenue by Region</Title>
              <BarList
                data={salesData.byRegion.map((item) => ({
                  name: item.region,
                  value: item.revenue,
                }))}
                className="mt-4"
                valueFormatter={(value: number) => `$${value.toLocaleString()}`}
              />
            </Card>

            <Card>
              <Title>Top Products</Title>
              <div className="mt-4 space-y-3">
                {salesData.topProducts.slice(0, 5).map((product, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0"
                  >
                    <div>
                      <Text className="font-medium">{product.product}</Text>
                      <Text className="text-xs text-gray-500">{product.quantity} units</Text>
                    </div>
                    <Text className="font-semibold">${product.revenue.toLocaleString()}</Text>
                  </div>
                ))}
              </div>
            </Card>
          </Grid>
        </div>
      )}

      {/* Customer Analytics */}
      {activeTab === 'customers' && customerData && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <Grid numItemsSm={2} numItemsLg={4} className="gap-6">
            <Card decoration="top" decorationColor="blue">
              <Text>Total Customers</Text>
              <Metric>{customerData.summary.totalCustomers.toLocaleString()}</Metric>
            </Card>

            <Card decoration="top" decorationColor="emerald">
              <Text>Total Revenue</Text>
              <Metric>${customerData.summary.totalSpent.toLocaleString()}</Metric>
            </Card>

            <Card decoration="top" decorationColor="amber">
              <Text>Avg. Spend/Customer</Text>
              <Metric>${customerData.summary.averageSpent.toFixed(2)}</Metric>
            </Card>

            <Card decoration="top" decorationColor="violet">
              <Text>Avg. Orders/Customer</Text>
              <Metric>{customerData.summary.averageOrders.toFixed(1)}</Metric>
            </Card>
          </Grid>

          {/* Charts */}
          <Grid numItemsLg={2} className="gap-6">
            <Card>
              <Title>Customers by Segment</Title>
              <DonutChart
                className="mt-4 h-72"
                data={customerData.bySegment.map((item) => ({
                  name: item.segment,
                  value: item.count,
                }))}
                category="value"
                index="name"
                valueFormatter={(value) => `${value} customers`}
                colors={['blue', 'emerald', 'amber']}
                showAnimation
              />
            </Card>

            <Card>
              <Title>Revenue by Segment</Title>
              <BarList
                data={customerData.bySegment.map((item) => ({
                  name: item.segment,
                  value: item.totalSpent,
                }))}
                className="mt-4"
                valueFormatter={(value: number) => `$${value.toLocaleString()}`}
              />
            </Card>
          </Grid>

          {/* Top Customers Table */}
          <Card>
            <Title>Top Customers</Title>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead>
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Orders
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Spent
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {customerData.topCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Text className="font-medium">{customer.name}</Text>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Text>{customer.company || '-'}</Text>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <Text>{customer.orderCount}</Text>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <Text className="font-semibold">
                          ${customer.totalSpent.toLocaleString()}
                        </Text>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
