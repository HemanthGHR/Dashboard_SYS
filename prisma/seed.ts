import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-company' },
    update: {},
    create: {
      name: 'Demo Company',
      slug: 'demo-company',
      subdomain: 'demo',
      primaryColor: '#3b82f6',
      secondaryColor: '#10b981',
      plan: 'enterprise',
      maxUsers: 100,
      maxDashboards: 50,
    },
  });

  console.log(`✅ Created tenant: ${tenant.name}`);

  // Create admin user
  const hashedPassword = await bcrypt.hash('Demo@123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { 
      tenantId_email: {
        tenantId: tenant.id,
        email: 'admin@demo.com'
      }
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@demo.com',
      passwordHash: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isActive: true,
    },
  });

  console.log(`✅ Created admin user: ${adminUser.email}`);

  // Create editor user
  const editorUser = await prisma.user.upsert({
    where: { 
      tenantId_email: {
        tenantId: tenant.id,
        email: 'editor@demo.com'
      }
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'editor@demo.com',
      passwordHash: hashedPassword,
      firstName: 'Editor',
      lastName: 'User',
      role: 'editor',
      isActive: true,
    },
  });

  console.log(`✅ Created editor user: ${editorUser.email}`);

  // Create viewer user
  const viewerUser = await prisma.user.upsert({
    where: { 
      tenantId_email: {
        tenantId: tenant.id,
        email: 'viewer@demo.com'
      }
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'viewer@demo.com',
      passwordHash: hashedPassword,
      firstName: 'Viewer',
      lastName: 'User',
      role: 'viewer',
      isActive: true,
    },
  });

  console.log(`✅ Created viewer user: ${viewerUser.email}`);

  // Create sample datasets
  const salesDataset = await prisma.dataset.upsert({
    where: { id: 'sales-dataset-demo' },
    update: {},
    create: {
      id: 'sales-dataset-demo',
      tenantId: tenant.id,
      name: 'Sales Data',
      description: 'Company sales transactions',
      sourceType: 'table',
      sourceConfig: { table: 'SalesData' },
      schema: {
        fields: [
          { name: 'date', type: 'date' },
          { name: 'region', type: 'string' },
          { name: 'category', type: 'string' },
          { name: 'product', type: 'string' },
          { name: 'quantity', type: 'number' },
          { name: 'revenue', type: 'number' },
        ],
      },
      cacheEnabled: true,
      cacheDuration: 3600,
    },
  });

  console.log(`✅ Created dataset: ${salesDataset.name}`);

  const customerDataset = await prisma.dataset.upsert({
    where: { id: 'customer-dataset-demo' },
    update: {},
    create: {
      id: 'customer-dataset-demo',
      tenantId: tenant.id,
      name: 'Customer Data',
      description: 'Customer information and segments',
      sourceType: 'table',
      sourceConfig: { table: 'CustomerData' },
      schema: {
        fields: [
          { name: 'name', type: 'string' },
          { name: 'email', type: 'string' },
          { name: 'segment', type: 'string' },
          { name: 'totalSpent', type: 'number' },
          { name: 'orderCount', type: 'number' },
        ],
      },
      cacheEnabled: true,
      cacheDuration: 3600,
    },
  });

  console.log(`✅ Created dataset: ${customerDataset.name}`);

  // Generate sample sales data
  const regions = ['North', 'South', 'East', 'West'];
  const categories = ['Electronics', 'Clothing', 'Food', 'Home & Garden', 'Sports'];
  const products: Record<string, string[]> = {
    Electronics: ['Laptop', 'Smartphone', 'Tablet', 'Headphones', 'Camera'],
    Clothing: ['T-Shirt', 'Jeans', 'Jacket', 'Shoes', 'Hat'],
    Food: ['Coffee', 'Snacks', 'Beverages', 'Organic Products', 'Frozen Meals'],
    'Home & Garden': ['Furniture', 'Decor', 'Plants', 'Tools', 'Lighting'],
    Sports: ['Running Shoes', 'Fitness Equipment', 'Sportswear', 'Accessories', 'Outdoor Gear'],
  };

  const salesData: Array<{
    tenantId: string;
    date: Date;
    region: string;
    category: string;
    product: string;
    quantity: number;
    revenue: number;
  }> = [];

  // Generate 1000 sales records over the past 90 days
  const now = new Date();
  for (let i = 0; i < 1000; i++) {
    const daysAgo = Math.floor(Math.random() * 90);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    const region = regions[Math.floor(Math.random() * regions.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const product = products[category][Math.floor(Math.random() * products[category].length)];
    const quantity = Math.floor(Math.random() * 10) + 1;
    const basePrice = Math.random() * 200 + 20;
    const revenue = Math.round(quantity * basePrice * 100) / 100;

    salesData.push({
      tenantId: tenant.id,
      date,
      region,
      category,
      product,
      quantity,
      revenue,
    });
  }

  await prisma.salesData.createMany({
    data: salesData,
    skipDuplicates: true,
  });

  console.log(`✅ Created ${salesData.length} sales records`);

  // Generate sample customer data
  const segments = ['enterprise', 'smb', 'individual'];
  const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Emily', 'Chris', 'Lisa', 'Tom', 'Anna'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Wilson', 'Taylor'];
  const companies = ['Acme Corp', 'Tech Solutions', 'Global Industries', 'Smart Systems', 'Digital Labs'];
  const countries = ['USA', 'UK', 'Canada', 'Germany', 'Australia'];
  const cities = ['New York', 'London', 'Toronto', 'Berlin', 'Sydney'];

  const customerData: Array<{
    tenantId: string;
    name: string;
    email: string;
    company: string;
    country: string;
    city: string;
    segment: string;
    totalSpent: number;
    orderCount: number;
  }> = [];

  for (let i = 0; i < 200; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const segment = segments[Math.floor(Math.random() * segments.length)];
    const totalSpent = Math.round(Math.random() * 50000 * 100) / 100;
    const company = companies[Math.floor(Math.random() * companies.length)];
    const countryIdx = Math.floor(Math.random() * countries.length);

    customerData.push({
      tenantId: tenant.id,
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
      company,
      country: countries[countryIdx],
      city: cities[countryIdx],
      segment,
      totalSpent,
      orderCount: Math.floor(Math.random() * 50) + 1,
    });
  }

  await prisma.customerData.createMany({
    data: customerData,
    skipDuplicates: true,
  });

  console.log(`✅ Created ${customerData.length} customer records`);

  // Create sample dashboards
  const salesDashboard = await prisma.dashboard.create({
    data: {
      tenantId: tenant.id,
      createdById: adminUser.id,
      name: 'Sales Overview',
      slug: 'sales-overview',
      description: 'Monitor sales performance across regions and categories',
      isPublic: false,
    },
  });

  console.log(`✅ Created dashboard: ${salesDashboard.name}`);

  // Create widgets for sales dashboard
  await prisma.widget.createMany({
    data: [
      {
        dashboardId: salesDashboard.id,
        type: 'kpi',
        title: 'Total Revenue',
        description: 'Total sales revenue',
        datasetId: salesDataset.id,
        config: {
          format: 'currency',
          showDelta: true,
          metric: 'revenue',
          aggregation: 'sum',
        },
        x: 0, y: 0, w: 3, h: 2,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'kpi',
        title: 'Total Orders',
        description: 'Number of transactions',
        datasetId: salesDataset.id,
        config: {
          format: 'number',
          metric: 'id',
          aggregation: 'count',
        },
        x: 3, y: 0, w: 3, h: 2,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'kpi',
        title: 'Average Order Value',
        description: 'Average transaction amount',
        datasetId: salesDataset.id,
        config: {
          format: 'currency',
          metric: 'revenue',
          aggregation: 'avg',
        },
        x: 6, y: 0, w: 3, h: 2,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'kpi',
        title: 'Total Quantity',
        description: 'Items sold',
        datasetId: salesDataset.id,
        config: {
          format: 'number',
          metric: 'quantity',
          aggregation: 'sum',
        },
        x: 9, y: 0, w: 3, h: 2,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'chart',
        title: 'Revenue Trend',
        description: 'Daily revenue over time',
        datasetId: salesDataset.id,
        config: {
          chartType: 'area',
          metrics: ['revenue'],
          dimensions: ['date'],
          aggregation: 'sum',
          smooth: true,
        },
        x: 0, y: 2, w: 8, h: 4,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'chart',
        title: 'Sales by Category',
        description: 'Revenue distribution by category',
        datasetId: salesDataset.id,
        config: {
          chartType: 'donut',
          metrics: ['revenue'],
          dimensions: ['category'],
          aggregation: 'sum',
        },
        x: 8, y: 2, w: 4, h: 4,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'chart',
        title: 'Regional Performance',
        description: 'Sales comparison by region',
        datasetId: salesDataset.id,
        config: {
          chartType: 'bar',
          metrics: ['revenue'],
          dimensions: ['region'],
          aggregation: 'sum',
        },
        x: 0, y: 6, w: 6, h: 4,
      },
      {
        dashboardId: salesDashboard.id,
        type: 'table',
        title: 'Top Products',
        description: 'Best selling products',
        datasetId: salesDataset.id,
        config: {
          columns: [
            { key: 'product', label: 'Product', sortable: true },
            { key: 'quantity', label: 'Quantity', type: 'number', sortable: true },
            { key: 'revenue', label: 'Revenue', type: 'currency', sortable: true },
          ],
          pageSize: 5,
        },
        x: 6, y: 6, w: 6, h: 4,
      },
    ],
  });

  console.log('✅ Created 8 widgets for Sales Overview');

  // Create customer dashboard
  const customerDashboard = await prisma.dashboard.create({
    data: {
      tenantId: tenant.id,
      createdById: adminUser.id,
      name: 'Customer Analytics',
      slug: 'customer-analytics',
      description: 'Customer segmentation and lifetime value analysis',
      isPublic: false,
    },
  });

  console.log(`✅ Created dashboard: ${customerDashboard.name}`);

  // Create widgets for customer dashboard
  await prisma.widget.createMany({
    data: [
      {
        dashboardId: customerDashboard.id,
        type: 'kpi',
        title: 'Total Customers',
        datasetId: customerDataset.id,
        config: {
          format: 'number',
          metric: 'id',
          aggregation: 'count',
        },
        x: 0, y: 0, w: 4, h: 2,
      },
      {
        dashboardId: customerDashboard.id,
        type: 'kpi',
        title: 'Total Lifetime Value',
        datasetId: customerDataset.id,
        config: {
          format: 'currency',
          metric: 'totalSpent',
          aggregation: 'sum',
        },
        x: 4, y: 0, w: 4, h: 2,
      },
      {
        dashboardId: customerDashboard.id,
        type: 'kpi',
        title: 'Avg. Lifetime Value',
        datasetId: customerDataset.id,
        config: {
          format: 'currency',
          metric: 'totalSpent',
          aggregation: 'avg',
        },
        x: 8, y: 0, w: 4, h: 2,
      },
      {
        dashboardId: customerDashboard.id,
        type: 'chart',
        title: 'Customer Segments',
        datasetId: customerDataset.id,
        config: {
          chartType: 'pie',
          metrics: ['id'],
          dimensions: ['segment'],
          aggregation: 'count',
        },
        x: 0, y: 2, w: 6, h: 4,
      },
      {
        dashboardId: customerDashboard.id,
        type: 'chart',
        title: 'LTV by Segment',
        datasetId: customerDataset.id,
        config: {
          chartType: 'bar',
          metrics: ['totalSpent'],
          dimensions: ['segment'],
          aggregation: 'sum',
        },
        x: 6, y: 2, w: 6, h: 4,
      },
    ],
  });

  console.log('✅ Created 5 widgets for Customer Analytics');

  console.log('\n✅ Database seeding completed!');
  console.log('\n📝 Demo Credentials:');
  console.log('   Admin: admin@demo.com / Demo@123');
  console.log('   Editor: editor@demo.com / Demo@123');
  console.log('   Viewer: viewer@demo.com / Demo@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
