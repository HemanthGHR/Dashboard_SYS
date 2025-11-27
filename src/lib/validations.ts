import { z } from 'zod';

// Auth schemas
export const registerSchema = z.object({
  tenant: z.object({
    name: z.string().min(2, 'Company name must be at least 2 characters'),
    subdomain: z
      .string()
      .min(3, 'Subdomain must be at least 3 characters')
      .max(50, 'Subdomain must be less than 50 characters')
      .regex(/^[a-z0-9-]+$/, 'Subdomain must be lowercase alphanumeric with hyphens only'),
    slug: z
      .string()
      .min(3, 'Slug must be at least 3 characters')
      .max(50, 'Slug must be less than 50 characters')
      .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens only'),
  }),
  user: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
  }),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  tenantSlug: z.string().optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// Dashboard schemas
export const createDashboardSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(100, 'Slug must be less than 100 characters')
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens only'),
  isPublic: z.boolean().optional().default(false),
  defaultLayout: z.any().optional(),
});

export const updateDashboardSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  isPublic: z.boolean().optional(),
  defaultLayout: z.any().optional(),
});

// Widget schemas
export const createWidgetSchema = z.object({
  type: z.enum(['chart', 'kpi', 'table', 'text', 'filter']),
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  description: z.string().max(500).optional(),
  datasetId: z.string().uuid().optional(),
  config: z.record(z.string(), z.any()),
  x: z.number().int().min(0).optional().default(0),
  y: z.number().int().min(0).optional().default(0),
  w: z.number().int().min(1).max(12).optional().default(4),
  h: z.number().int().min(1).max(12).optional().default(4),
});

export const updateWidgetSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  datasetId: z.string().uuid().optional().nullable(),
  config: z.record(z.string(), z.any()).optional(),
  x: z.number().int().min(0).optional(),
  y: z.number().int().min(0).optional(),
  w: z.number().int().min(1).max(12).optional(),
  h: z.number().int().min(1).max(12).optional(),
});

// Layout schema
export const saveLayoutSchema = z.object({
  layouts: z.object({
    lg: z.array(
      z.object({
        i: z.string(),
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
      })
    ),
    md: z.array(
      z.object({
        i: z.string(),
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
      })
    ).optional(),
    sm: z.array(
      z.object({
        i: z.string(),
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
      })
    ).optional(),
    xs: z.array(
      z.object({
        i: z.string(),
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
      })
    ).optional(),
  }),
});

// Dataset schemas
export const createDatasetSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  connectionId: z.string().uuid().optional(),
  sourceType: z.enum(['query', 'table', 'csv', 'api', 'sample']),
  sourceConfig: z.record(z.string(), z.any()),
  schema: z.record(z.string(), z.any()).optional(),
  cacheEnabled: z.boolean().optional().default(true),
  cacheDuration: z.number().int().min(0).optional().default(300),
});

export const queryDatasetSchema = z.object({
  aggregations: z
    .array(
      z.object({
        field: z.string(),
        function: z.enum(['sum', 'avg', 'count', 'min', 'max']),
        alias: z.string().optional(),
      })
    )
    .optional(),
  groupBy: z.array(z.string()).optional(),
  filters: z
    .array(
      z.object({
        field: z.string(),
        operator: z.enum(['=', '!=', '>', '<', '>=', '<=', 'in', 'like']),
        value: z.any(),
      })
    )
    .optional(),
  orderBy: z
    .array(
      z.object({
        field: z.string(),
        direction: z.enum(['asc', 'desc']),
      })
    )
    .optional(),
  limit: z.number().int().min(1).max(10000).optional(),
});

// User schemas
export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum(['admin', 'editor', 'viewer']).optional().default('viewer'),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  role: z.enum(['admin', 'editor', 'viewer']).optional(),
  isActive: z.boolean().optional(),
});

// Export types
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateDashboardInput = z.infer<typeof createDashboardSchema>;
export type UpdateDashboardInput = z.infer<typeof updateDashboardSchema>;
export type CreateWidgetInput = z.infer<typeof createWidgetSchema>;
export type UpdateWidgetInput = z.infer<typeof updateWidgetSchema>;
export type SaveLayoutInput = z.infer<typeof saveLayoutSchema>;
export type CreateDatasetInput = z.infer<typeof createDatasetSchema>;
export type QueryDatasetInput = z.infer<typeof queryDatasetSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
