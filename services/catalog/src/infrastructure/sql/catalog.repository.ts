import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type {
  CatalogItem,
  CatalogItemChanges,
  CatalogItemDetail,
  CatalogModifier,
  CatalogRepository,
  ItemCompositionInput,
  NewCatalogItem,
} from '../../application/catalog.repository.js';
import type { CatalogDatabase } from '../database/pool.js';
import {
  itemVariants,
  menuItems,
  modifierGroups,
  modifiers,
  type MenuItemRow,
} from '../database/schema.js';

function toItem(row: MenuItemRow): CatalogItem {
  return {
    id: row.id,
    brandId: row.brandId,
    name: row.name,
    description: row.description,
    currency: row.currency,
    priceMinor: row.priceMinor,
    published: row.published,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class SqlCatalogRepository implements CatalogRepository {
  constructor(@InjectDrizzle() private readonly db: CatalogDatabase) {}

  async insert(input: NewCatalogItem): Promise<CatalogItem> {
    const [row] = await this.db
      .insert(menuItems)
      .values({
        id: input.id ?? randomUUID(),
        brandId: input.brandId,
        name: input.name,
        description: input.description ?? null,
        currency: input.currency,
        priceMinor: input.priceMinor,
      })
      .returning();
    return toItem(row);
  }

  async findById(id: string): Promise<CatalogItem | null> {
    const [row] = await this.db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, id))
      .limit(1);
    return row ? toItem(row) : null;
  }

  async findDetailById(id: string): Promise<CatalogItemDetail | null> {
    const item = await this.findById(id);
    if (!item) return null;

    const [variantRows, groupRows, modifierRows] = await Promise.all([
      this.db
        .select()
        .from(itemVariants)
        .where(eq(itemVariants.itemId, id))
        .orderBy(asc(itemVariants.position)),
      this.db
        .select()
        .from(modifierGroups)
        .where(eq(modifierGroups.itemId, id))
        .orderBy(asc(modifierGroups.position)),
      this.db
        .select({ modifier: modifiers, groupId: modifierGroups.id })
        .from(modifiers)
        .innerJoin(modifierGroups, eq(modifiers.groupId, modifierGroups.id))
        .where(eq(modifierGroups.itemId, id))
        .orderBy(asc(modifiers.position)),
    ]);

    const modifiersByGroup = new Map<string, CatalogModifier[]>();
    for (const row of modifierRows) {
      const list = modifiersByGroup.get(row.groupId) ?? [];
      list.push({
        id: row.modifier.id,
        name: row.modifier.name,
        priceDeltaMinor: row.modifier.priceDeltaMinor,
      });
      modifiersByGroup.set(row.groupId, list);
    }

    return {
      ...item,
      variants: variantRows.map((row) => ({
        id: row.id,
        name: row.name,
        priceMinor: row.priceMinor,
      })),
      modifierGroups: groupRows.map((row) => ({
        id: row.id,
        name: row.name,
        minSelections: row.minSelections,
        maxSelections: row.maxSelections,
        required: row.required,
        modifiers: modifiersByGroup.get(row.id) ?? [],
      })),
    };
  }

  async listByBrand(brandId: string): Promise<CatalogItem[]> {
    const rows = await this.db
      .select()
      .from(menuItems)
      .where(eq(menuItems.brandId, brandId))
      .orderBy(asc(menuItems.id));
    return rows.map(toItem);
  }

  async update(
    id: string,
    expectedVersion: number,
    changes: CatalogItemChanges,
  ): Promise<CatalogItem | null> {
    const [row] = await this.db
      .update(menuItems)
      .set({
        ...changes,
        version: sql`${menuItems.version} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(menuItems.id, id), eq(menuItems.version, expectedVersion)))
      .returning();
    return row ? toItem(row) : null;
  }

  async setPublished(
    id: string,
    expectedVersion: number,
    published: boolean,
  ): Promise<CatalogItem | null> {
    const [row] = await this.db
      .update(menuItems)
      .set({
        published,
        version: sql`${menuItems.version} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(menuItems.id, id), eq(menuItems.version, expectedVersion)))
      .returning();
    return row ? toItem(row) : null;
  }

  async replaceComposition(
    id: string,
    expectedVersion: number,
    composition: ItemCompositionInput,
  ): Promise<CatalogItemDetail | null> {
    await this.db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(menuItems)
        .where(eq(menuItems.id, id))
        .limit(1)
        .for('update');

      if (!item || item.version !== expectedVersion) {
        return;
      }

      const groupIdRows = await tx
        .select({ id: modifierGroups.id })
        .from(modifierGroups)
        .where(eq(modifierGroups.itemId, id));

      if (groupIdRows.length > 0) {
        await tx
          .delete(modifiers)
          .where(
            inArray(
              modifiers.groupId,
              groupIdRows.map((row) => row.id),
            ),
          );
      }

      await tx.delete(modifierGroups).where(eq(modifierGroups.itemId, id));
      await tx.delete(itemVariants).where(eq(itemVariants.itemId, id));

      await tx.insert(itemVariants).values(
        composition.variants.map((variant, position) => ({
          id: randomUUID(),
          itemId: id,
          name: variant.name,
          priceMinor: variant.priceMinor,
          position,
        })),
      );

      const insertedGroups = await tx
        .insert(modifierGroups)
        .values(
          composition.modifierGroups.map((group, position) => ({
            id: randomUUID(),
            itemId: id,
            name: group.name,
            minSelections: group.minSelections,
            maxSelections: group.maxSelections,
            required: group.required,
            position,
          })),
        )
        .returning();

      const modifierValues = composition.modifierGroups.flatMap(
        (group, groupIndex) =>
          group.modifiers.map((modifier, position) => ({
            id: randomUUID(),
            groupId: insertedGroups[groupIndex].id,
            name: modifier.name,
            priceDeltaMinor: modifier.priceDeltaMinor,
            position,
          })),
      );

      if (modifierValues.length > 0) {
        await tx.insert(modifiers).values(modifierValues);
      }

      await tx
        .update(menuItems)
        .set({
          version: sql`${menuItems.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(menuItems.id, id));
    });

    const updated = await this.findDetailById(id);
    return updated && updated.version === expectedVersion + 1 ? updated : null;
  }
}
