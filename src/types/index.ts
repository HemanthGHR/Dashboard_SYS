// Type definitions for the application

// Tenant types
export interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  customCss: string | null;
  plan: 'free' | 'pro' | 'enterprise';
  maxUsers: number;
  maxDashboards: number;
  storageLimit: bigint;
  status: 'active' | 'suspended' | 'cancelled';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// User types
export interface User {
  id: string;
  tenantId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  role: 'admin' | 'editor' | 'viewer';
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithTenant extends User {
  tenant: Tenant;
}

// Dashboard types
export interface Dashboard {
  id: string;
  tenantId: string;
  createdById: string;
  name: string;
  description: string | null;
  slug: string;
  isPublic: boolean;
  isTemplate: boolean;
  defaultLayout: DashboardLayouts | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardWithRelations extends Dashboard {
  createdBy: Pick<User, 'id' | 'firstName' | 'lastName'>;
  widgets: Widget[];
  _count?: {
    widgets: number;
  };
}

// Widget types
export type WidgetType = 'chart' | 'kpi' | 'table' | 'text' | 'filter';

export interface Widget {
  id: string;
  dashboardId: string;
  type: WidgetType;
  title: string;
  description: string | null;
  datasetId: string | null;
  config: WidgetConfig;
  x: number;
  y: number;
  w: number;
  h: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WidgetWithDataset extends Widget {
  dataset: Pick<Dataset, 'id' | 'name'> | null;
}

// Widget configuration types
export type ChartType = 'line' | 'bar' | 'area' | 'donut' | 'pie' | 'scatter' | 'heatmap' | 'funnel' | 'gauge';

export interface ChartConfig {
  chartType: ChartType;
  xAxis?: string;
  yAxis?: string[];
  colors?: string[];
  valueField?: string;
  labelField?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  stacked?: boolean;
  valueFormatter?: string;
}

export interface KPIConfig {
  valueField: string;
  changeField?: string;
  label: string;
  formatter?: string;
  showChange?: boolean;
  icon?: string;
  color?: string;
}

export interface TableConfig {
  columns: Array<{
    field: string;
    header: string;
    width?: number;
    sortable?: boolean;
    filterable?: boolean;
  }>;
  pageSize?: number;
  showPagination?: boolean;
}

export interface TextConfig {
  content: string;
  format?: 'plain' | 'markdown' | 'html';
}

export interface FilterConfig {
  filterType: 'select' | 'multiselect' | 'date' | 'daterange' | 'search';
  field: string;
  label: string;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: unknown;
}

export type WidgetConfig = ChartConfig | KPIConfig | TableConfig | TextConfig | FilterConfig;

// Layout types
export interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
}

export interface DashboardLayouts {
  lg: LayoutItem[];
  md?: LayoutItem[];
  sm?: LayoutItem[];
  xs?: LayoutItem[];
  xxs?: LayoutItem[];
}

// Dataset types
export interface Dataset {
  id: string;
  tenantId: string;
  connectionId: string | null;
  name: string;
  description: string | null;
  sourceType: 'query' | 'table' | 'csv' | 'api' | 'sample';
  sourceConfig: Record<string, unknown>;
  schema: DatasetSchema | null;
  cacheEnabled: boolean;
  cacheDuration: number;
  lastCachedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DatasetSchema {
  columns: Array<{
    name: string;
    type: 'string' | 'number' | 'date' | 'boolean';
    description?: string;
  }>;
}

export interface DataConnection {
  id: string;
  tenantId: string;
  name: string;
  type: 'postgresql' | 'mysql' | 'mongodb' | 'api' | 'csv';
  config: Record<string, unknown>;
  isActive: boolean;
  lastTestedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Analytics types
export interface SalesData {
  id: string;
  tenantId: string;
  date: Date;
  product: string;
  category: string;
  region: string;
  revenue: number;
  quantity: number;
  customerId: string | null;
  createdAt: Date;
}

export interface CustomerData {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  company: string | null;
  country: string;
  city: string;
  segment: 'enterprise' | 'smb' | 'individual';
  totalSpent: number;
  orderCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesSummary {
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  revenueChange: number;
}

export interface SalesAnalytics {
  summary: SalesSummary;
  timeSeries: Array<{
    date: string;
    revenue: number;
    quantity: number;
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

// Filter types
export interface FilterState {
  dateRange: {
    from: Date;
    to: Date;
  };
  region?: string;
  category?: string;
  [key: string]: unknown;
}

// Audit log types
export interface AuditLog {
  id: string;
  tenantId: string;
  userId: string | null;
  action: 'login' | 'logout' | 'create' | 'update' | 'delete' | 'export';
  resource: 'dashboard' | 'widget' | 'dataset' | 'user' | 'tenant';
  resourceId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

// Auth types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role' | 'tenantId'>;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResponse {
  tenant: Pick<Tenant, 'id' | 'name' | 'subdomain'>;
  user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role'>;
  accessToken: string;
  refreshToken: string;
}
