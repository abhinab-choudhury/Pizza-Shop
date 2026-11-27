import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CreateItem } from './create-item.js';
import {
  CATALOG_REPOSITORY,
  type CatalogItem,
  type CatalogRepository,
  type NewCatalogItem,
} from './catalog.repository.js';

describe('CreateItem', () => {
  let createItem: CreateItem;
  let inserted: NewCatalogItem | undefined;

  const repository: CatalogRepository = {
    insert: async (input) => {
      inserted = input;
      return { ...input, id: input.id!, description: input.description ?? null, published: false, version: 1, createdAt: new Date(), updatedAt: new Date() } as CatalogItem;
    },
    findById: async () => null,
    findDetailById: async () => null,
    listByBrand: async () => [],
    update: async () => null,
    setPublished: async () => null,
    replaceComposition: async () => null,
  };

  beforeEach(async () => {
    inserted = undefined;
    const module: TestingModule = await Test.createTestingModule({
      providers: [CreateItem, { provide: CATALOG_REPOSITORY, useValue: repository }],
    }).compile();
    createItem = module.get(CreateItem);
  });

  it('creates an item with minor units', async () => {
    const item = await createItem.run({
      brandId: 'brand_1',
      name: 'Paneer bowl',
      currency: 'INR',
      priceMinor: 14900,
    });
    expect(item.priceMinor).toBe(14900);
    expect(inserted?.id).toBeDefined();
  });

  it('rejects a negative price', async () => {
    await expect(
      createItem.run({ brandId: 'brand_1', name: 'Bad bowl', currency: 'INR', priceMinor: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(inserted).toBeUndefined();
  });
});
