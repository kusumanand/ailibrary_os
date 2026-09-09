const { z } = require('zod');

const shelfCreateSchema = z.object({
  branchId: z.string().uuid().optional().nullable(),
  floor: z.string().min(1).max(100).default('Ground Floor'),
  section: z.string().min(1).max(150).default('General'),
  rackNumber: z.string().min(1).max(100).default('R-01'),
  name: z.string().min(1).max(255),
  code: z.string().min(1).max(100).optional().nullable(),
  capacity: z.number().int().min(1).max(10000).default(100),
  status: z.enum(['active', 'inactive', 'full']).optional().default('active'),
  description: z.string().optional().nullable()
});

const shelfUpdateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  code: z.string().min(1).max(100).optional(),
  capacity: z.number().int().min(1).max(10000).optional(),
  status: z.enum(['active', 'inactive', 'full']).optional(),
  description: z.string().optional().nullable()
});

const moveCopySchema = z.object({
  copyId: z.string().uuid(),
  targetShelfId: z.string().uuid()
});

module.exports = {
  shelfCreateSchema,
  shelfUpdateSchema,
  moveCopySchema
};
