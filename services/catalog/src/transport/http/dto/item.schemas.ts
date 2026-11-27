import { z } from 'zod';

export const createItemSchema = z
  .strictObject({
    brandId: z.string().min(1),
    name: z.string().trim().min(1).max(200),
    description: z.string().max(2000).nullish(),
    currency: z.string().regex(/^[A-Z]{3}$/),
    priceMinor: z.number().int().nonnegative(),
  })
  .meta({
    examples: [
      {
        brandId: 'brand_1',
        name: 'Paneer bowl',
        description: 'Bowl with paneer and rice',
        currency: 'INR',
        priceMinor: 14900,
      },
    ],
  });

export const updateItemSchema = z
  .strictObject({
    version: z.number().int().positive(),
    name: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(2000).nullish(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    priceMinor: z.number().int().nonnegative().optional(),
  })
  .meta({ examples: [{ version: 1, priceMinor: 15900 }] });

export const publishItemSchema = z
  .strictObject({
    version: z.number().int().positive(),
    published: z.boolean(),
  })
  .meta({ examples: [{ version: 1, published: true }] });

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

export const compositionSchema = z
  .strictObject({
    version: z.number().int().positive(),
    variants: z.array(variantSchema).min(1).max(20),
    modifierGroups: z.array(modifierGroupSchema).max(10),
  })
  .meta({
    examples: [
      {
        version: 1,
        variants: [
          { name: 'Regular', priceMinor: 14900 },
          { name: 'Large', priceMinor: 19900 },
        ],
        modifierGroups: [
          {
            name: 'Extra toppings',
            minSelections: 0,
            maxSelections: 2,
            required: false,
            modifiers: [{ name: 'Extra cheese', priceDeltaMinor: 5000 }],
          },
        ],
      },
    ],
  });

export const itemIdExample = 'a0b30b1d-3108-4aba-af19-71a321b17159';

export const itemIdSchema = z.uuid().meta({
  description: 'Menu item id (UUID)',
  examples: [itemIdExample],
});
export const brandIdSchema = z
  .string()
  .min(1)
  .meta({ examples: ['brand_1'] });

export type CreateItemBody = z.infer<typeof createItemSchema>;
export type UpdateItemBody = z.infer<typeof updateItemSchema>;
export type PublishItemBody = z.infer<typeof publishItemSchema>;
export type CompositionBody = z.infer<typeof compositionSchema>;
