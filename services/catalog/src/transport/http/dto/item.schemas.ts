import { z } from 'zod';

export const createItemSchema = z.strictObject({
  brandId: z.string().min(1),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).nullish(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  priceMinor: z.number().int().nonnegative(),
});

export const updateItemSchema = z.strictObject({
  version: z.number().int().positive(),
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullish(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  priceMinor: z.number().int().nonnegative().optional(),
});

export const publishItemSchema = z.strictObject({
  version: z.number().int().positive(),
  published: z.boolean(),
});

export const variantSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  priceMinor: z.number().int().nonnegative(),
});

export const modifierSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  priceDeltaMinor: z.number().int(),
});

export const modifierGroupSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  minSelections: z.number().int().nonnegative(),
  maxSelections: z.number().int().positive(),
  required: z.boolean(),
  modifiers: z.array(modifierSchema).min(1).max(30),
});

export const compositionSchema = z.strictObject({
  version: z.number().int().positive(),
  variants: z.array(variantSchema).min(1).max(20),
  modifierGroups: z.array(modifierGroupSchema).max(10),
});

export const itemIdSchema = z.string().min(1);
export const brandIdSchema = z.string().min(1);

export type CreateItemBody = z.infer<typeof createItemSchema>;
export type UpdateItemBody = z.infer<typeof updateItemSchema>;
export type PublishItemBody = z.infer<typeof publishItemSchema>;
export type CompositionBody = z.infer<typeof compositionSchema>;
