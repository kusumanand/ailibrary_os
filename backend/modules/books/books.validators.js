const { z } = require('zod');

const bookCreateSchema = z.object({
  isbn: z.string().min(1).max(50),
  title: z.string().min(1).max(500),
  subtitle: z.string().max(500).optional().nullable(),
  author: z.string().min(1).max(300),
  publisher: z.string().max(300).optional().nullable(),
  publishYear: z.number().int().min(0).max(2200).optional().nullable(),
  edition: z.string().max(100).optional().nullable(),
  language: z.string().max(100).optional().nullable(),
  category: z.string().max(150).optional().nullable(),
  subject: z.string().max(150).optional().nullable(),
  description: z.string().optional().nullable(),
  pages: z.number().int().min(0).optional().nullable(),
  price: z.number().min(0).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  shelfId: z.string().uuid().optional().nullable(),
  rack: z.string().max(200).optional().nullable(),
  count: z.number().int().min(1).max(100).optional().default(1)
});

const bookUpdateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  subtitle: z.string().max(500).optional().nullable(),
  author: z.string().min(1).max(300).optional(),
  publisher: z.string().max(300).optional().nullable(),
  publishYear: z.number().int().min(0).max(2200).optional().nullable(),
  edition: z.string().max(100).optional().nullable(),
  language: z.string().max(100).optional().nullable(),
  category: z.string().max(150).optional().nullable(),
  subject: z.string().max(150).optional().nullable(),
  description: z.string().optional().nullable(),
  pages: z.number().int().min(0).optional().nullable(),
  price: z.number().min(0).optional().nullable()
});

const copyAddSchema = z.object({
  branchId: z.string().uuid().optional().nullable(),
  shelfId: z.string().uuid().optional().nullable(),
  rack: z.string().max(200).optional().nullable(),
  condition: z.enum(['new', 'good', 'damaged', 'lost']).optional().default('new'),
  count: z.number().int().min(1).max(100).optional().default(1),
  customBarcodes: z.array(z.string()).optional()
});

const copyUpdateSchema = z.object({
  branchId: z.string().uuid().optional().nullable(),
  rack: z.string().max(200).optional().nullable(),
  condition: z.enum(['new', 'good', 'damaged', 'lost']).optional(),
  status: z.enum(['available', 'issued', 'reserved', 'in_repair', 'lost', 'damaged', 'withdrawn']).optional()
});

const bookImportRowSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().min(1, 'ISBN is required'),
  category: z.string().optional().default('General'),
  publisher: z.string().optional().default(''),
  publishYear: z.coerce.number().int().min(1000).max(2100).optional().nullable(),
  copiesCount: z.coerce.number().int().min(1).max(50).optional().default(1)
});

module.exports = {
  bookCreateSchema,
  bookUpdateSchema,
  copyAddSchema,
  copyUpdateSchema,
  bookImportRowSchema
};
