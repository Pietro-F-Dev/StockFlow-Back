import { z } from 'zod';

// No defaults here: zod 4 also applies them inside `.partial()`, so updating a
// single field would reset the omitted ones to 0.
const productBase = z.object({
  name: z.string().min(1).max(200),
  sku: z.string().min(1).max(50).trim().toUpperCase(),
  category: z.string().min(1).max(100),
  costPrice: z.number().int().min(0),
  salePrice: z.number().int().min(0),
  taxCents: z.number().int(),
  shippingCents: z.number().int(),
  quantity: z.number().int().min(0),
  minStock: z.number().int().min(0),
});

export const createProductSchema = productBase.extend({
  taxCents: productBase.shape.taxCents.default(0),
  shippingCents: productBase.shape.shippingCents.default(0),
  minStock: productBase.shape.minStock.default(0),
});

export const updateProductSchema = productBase.partial();

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
