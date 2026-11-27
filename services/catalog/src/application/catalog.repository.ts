export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface CatalogItem {
  id: string;
  brandId: string;
  name: string;
  description: string | null;
  currency: string;
  priceMinor: number;
  published: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewCatalogItem {
  id?: string;
  brandId: string;
  name: string;
  description?: string | null;
  currency: string;
  priceMinor: number;
}

export interface CatalogItemChanges {
  name?: string;
  description?: string | null;
  currency?: string;
  priceMinor?: number;
}

export interface VariantInput {
  name: string;
  priceMinor: number;
}

export interface ModifierInput {
  name: string;
  priceDeltaMinor: number;
}

export interface ModifierGroupInput {
  name: string;
  minSelections: number;
  maxSelections: number;
  required: boolean;
  modifiers: ModifierInput[];
}

export interface ItemCompositionInput {
  variants: VariantInput[];
  modifierGroups: ModifierGroupInput[];
}

export interface CatalogVariant {
  id: string;
  name: string;
  priceMinor: number;
}

export interface CatalogModifier {
  id: string;
  name: string;
  priceDeltaMinor: number;
}

export interface CatalogModifierGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  required: boolean;
  modifiers: CatalogModifier[];
}

export interface CatalogItemDetail extends CatalogItem {
  variants: CatalogVariant[];
  modifierGroups: CatalogModifierGroup[];
}

export interface CatalogRepository {
  insert(input: NewCatalogItem): Promise<CatalogItem>;
  findById(id: string): Promise<CatalogItem | null>;
  findDetailById(id: string): Promise<CatalogItemDetail | null>;
  listByBrand(brandId: string): Promise<CatalogItem[]>;
  update(id: string, expectedVersion: number, changes: CatalogItemChanges): Promise<CatalogItem | null>;
  setPublished(id: string, expectedVersion: number, published: boolean): Promise<CatalogItem | null>;
  replaceComposition(
    id: string,
    expectedVersion: number,
    composition: ItemCompositionInput,
  ): Promise<CatalogItemDetail | null>;
}
