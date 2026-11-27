import { bigint, boolean, char, index, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const menuItems = pgTable(
  'menu_items',
  {
    id: text('id').primaryKey(),
    brandId: text('brand_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    currency: char('currency', { length: 3 }).notNull(),
    priceMinor: bigint('price_minor', { mode: 'number' }).notNull(),
    published: boolean('published').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('menu_items_brand_published_idx').on(table.brandId, table.published)],
);

export const itemVariants = pgTable(
  'item_variants',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priceMinor: bigint('price_minor', { mode: 'number' }).notNull(),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('item_variants_item_idx').on(table.itemId),
    uniqueIndex('item_variants_item_name_idx').on(table.itemId, table.name),
  ],
);

export const modifierGroups = pgTable(
  'modifier_groups',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    minSelections: integer('min_selections').notNull().default(0),
    maxSelections: integer('max_selections').notNull(),
    required: boolean('required').notNull().default(false),
    position: integer('position').notNull().default(0),
  },
  (table) => [
    index('modifier_groups_item_idx').on(table.itemId),
    uniqueIndex('modifier_groups_item_name_idx').on(table.itemId, table.name),
  ],
);

export const modifiers = pgTable(
  'modifiers',
  {
    id: text('id').primaryKey(),
    groupId: text('group_id')
      .notNull()
      .references(() => modifierGroups.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priceDeltaMinor: bigint('price_delta_minor', { mode: 'number' })
      .notNull()
      .default(0),
    position: integer('position').notNull().default(0),
  },
  (table) => [
    index('modifiers_group_idx').on(table.groupId),
    uniqueIndex('modifiers_group_name_idx').on(table.groupId, table.name),
  ],
);


export type MenuItemRow = typeof menuItems.$inferSelect;
export type NewMenuItemRow = typeof menuItems.$inferInsert;
