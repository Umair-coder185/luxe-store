import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z.string().refine((val) => OBJECT_ID_REGEX.test(val), {
  message: 'Invalid ObjectId',
});

export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;
export const PHONE_REGEX = /^\+?(?:[\s().-]*\d){7,15}[\s().-]*$/;

export const checkoutCartItemSchema = z.object({
  productId: objectIdSchema,
  variantId: z.union([objectIdSchema, z.null()]).optional().transform(v => v || null),
  quantity: z.number().int().positive().min(1),
}).strict();

export const checkoutCartRequestSchema = z.object({
  items: z.array(checkoutCartItemSchema).min(1, 'Cart cannot be empty'),
}).strict();

export const checkoutContactSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name cannot exceed 100 characters'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name cannot exceed 100 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Valid email is required')
    .max(254, 'Email cannot exceed 254 characters')
    .regex(EMAIL_REGEX, 'Valid email is required'),
  phone: z
    .string()
    .trim()
    .min(1, 'Valid phone number is required')
    .max(30, 'Phone number cannot exceed 30 characters')
    .regex(PHONE_REGEX, 'Valid phone number is required'),
}).strict();

export const checkoutShippingAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .max(200, 'Full name cannot exceed 200 characters'),
  street: z
    .string()
    .trim()
    .min(1, 'Street address is required')
    .max(200, 'Street address cannot exceed 200 characters'),
  addressLine2: z
    .string()
    .trim()
    .max(200, 'Apartment, suite, etc. cannot exceed 200 characters')
    .optional()
    .default(''),
  city: z
    .string()
    .trim()
    .min(1, 'City is required')
    .max(100, 'City cannot exceed 100 characters'),
  state: z
    .string()
    .trim()
    .max(100, 'State / Province cannot exceed 100 characters')
    .optional()
    .default(''),
  zip: z
    .string()
    .trim()
    .min(1, 'Postal code is required')
    .max(30, 'Postal code cannot exceed 30 characters'),
  country: z
    .string()
    .trim()
    .min(1, 'Country is required')
    .max(100, 'Country cannot exceed 100 characters'),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number cannot exceed 30 characters')
    .refine((val) => !val || PHONE_REGEX.test(val), {
      message: 'Valid phone number is required',
    })
    .optional(),
}).strict();

export const checkoutFormSchema = z.object({
  contact: checkoutContactSchema,
  address: checkoutShippingAddressSchema,
  items: z.array(checkoutCartItemSchema).min(1, 'Cart cannot be empty').optional(),
}).strict();

export const checkoutSubmissionSchema = checkoutFormSchema;

export const createOrderRequestSchema = z.object({
  contact: checkoutContactSchema,
  address: checkoutShippingAddressSchema,
  items: z.array(checkoutCartItemSchema).min(1, 'Cart cannot be empty'),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, 'Invalid idempotency key')
    .max(128, 'Invalid idempotency key')
    .optional(),
}).strict();


