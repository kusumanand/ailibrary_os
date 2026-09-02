const { z } = require('zod');

/**
 * Members Validators
 * Single Responsibility: Zod request validation schemas for members domain.
 */
const memberCreateSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(320),
  password: z.string().min(6).max(200).optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  membershipPlanId: z.union([z.string().min(1), z.number().int()]).optional().nullable(),
  branchId: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable()
});

const memberUpdateSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(320),
  phone: z.string().max(50).optional().nullable(),
  membershipPlanId: z.union([z.string().min(1), z.number().int()]).optional().nullable(),
  branchId: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable()
});

const walletDepositSchema = z.object({
  amount: z.coerce.number().positive().finite()
});

module.exports = {
  memberCreateSchema,
  memberUpdateSchema,
  walletDepositSchema
};
