const { z } = require('zod');

/**
 * Members Validators
 * Single Responsibility: Zod request validation schemas for members domain.
 */
const emptyToNull = val => (val === '' || val === undefined ? null : val);

const phoneValidator = z.preprocess(emptyToNull, z.string().refine(val => {
  if (!val) return true;
  const digits = String(val).replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91')) || (digits.length === 11 && digits.startsWith('0'));
}, { message: 'Mobile number must be exactly 10 digits' }).optional().nullable());

const memberCreateSchema = z.object({
  name: z.preprocess(emptyToNull, z.string().max(200).optional().nullable()),
  fullName: z.preprocess(emptyToNull, z.string().max(200).optional().nullable()),
  email: z.string({ required_error: 'Email is required' }).email('Please provide a valid email address').max(320),
  password: z.string({ required_error: 'Password is required' }).min(6, 'Password must be at least 6 characters long').max(200),
  phone: phoneValidator,
  phoneNumber: phoneValidator,
  membershipPlanId: z.preprocess(emptyToNull, z.union([z.string().min(1), z.number().int()]).optional().nullable()),
  branchId: z.preprocess(emptyToNull, z.string().optional().nullable()),
  address: z.preprocess(emptyToNull, z.string().optional().nullable()),
  city: z.preprocess(emptyToNull, z.string().optional().nullable()),
  state: z.preprocess(emptyToNull, z.string().optional().nullable()),
  pincode: z.preprocess(emptyToNull, z.string().optional().nullable()),
  dateOfBirth: z.preprocess(emptyToNull, z.string().optional().nullable()),
  expiryDate: z.preprocess(emptyToNull, z.string().optional().nullable())
}).refine(data => Boolean((data.name && data.name.trim()) || (data.fullName && data.fullName.trim())), {
  message: 'Full name is required',
  path: ['name']
});

const memberUpdateSchema = z.object({
  name: z.preprocess(emptyToNull, z.string().max(200).optional().nullable()),
  fullName: z.preprocess(emptyToNull, z.string().max(200).optional().nullable()),
  email: z.preprocess(emptyToNull, z.string().email('Please provide a valid email address').max(320).optional().nullable()),
  phone: phoneValidator,
  phoneNumber: phoneValidator,
  membershipPlanId: z.preprocess(emptyToNull, z.union([z.string().min(1), z.number().int()]).optional().nullable()),
  branchId: z.preprocess(emptyToNull, z.string().optional().nullable()),
  address: z.preprocess(emptyToNull, z.string().optional().nullable()),
  city: z.preprocess(emptyToNull, z.string().optional().nullable()),
  state: z.preprocess(emptyToNull, z.string().optional().nullable()),
  pincode: z.preprocess(emptyToNull, z.string().optional().nullable()),
  dateOfBirth: z.preprocess(emptyToNull, z.string().optional().nullable()),
  expiryDate: z.preprocess(emptyToNull, z.string().optional().nullable())
});

const walletDepositSchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0').finite()
});

module.exports = {
  memberCreateSchema,
  memberUpdateSchema,
  walletDepositSchema
};

