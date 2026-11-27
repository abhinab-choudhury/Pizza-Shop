import {
  INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { CATALOG_REPOSITORY } from '../src/application/catalog.repository.js';
import type {
  CatalogItem,
  CatalogItemDetail,
  CatalogRepository,
} from '../src/application/catalog.repository.js';
import { CreateItem } from '../src/application/create-item.js';
import { GetItem } from '../src/application/get-item.js';
import { GetMenu } from '../src/application/get-menu.js';
import { PublishMenu } from '../src/application/publish-menu.js';
import { ReplaceItemComposition } from '../src/application/replace-item-composition.js';
import { UpdateItem } from '../src/application/update-item.js';
import { CatalogController } from '../src/transport/http/catalog.controller.js';
import { HealthController } from '../src/transport/http/health.controller.js';
import { AllExceptionsFilter } from '../src/transport/http/filters/all-exceptions.filter.js';
import { RequestIdInterceptor } from '../src/transport/http/interceptors/request-id.interceptor.js';
import { RequestLoggingInterceptor } from '../src/transport/http/interceptors/request-logging.interceptor.js';

function makeItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 'item_1',
    brandId: 'brand_1',
    name: 'Paneer bowl',
    description: null,
    currency: 'INR',
    priceMinor: 14900,
    published: false,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeDetail(
  overrides: Partial<CatalogItemDetail> = {},
): CatalogItemDetail {
  return {
    ...makeItem(),
    variants: [{ id: 'variant_1', name: 'Regular', priceMinor: 14900 }],
    modifierGroups: [],
    ...overrides,
  };
}

let existingItem: CatalogItem | null;
let detailItem: CatalogItemDetail | null;
let replaceResult: CatalogItemDetail | null;

const repository = {
  insert: async () => {
    throw new Error('not used in this test');
  },
  findById: async () => existingItem,
  findDetailById: async () => detailItem,
  listByBrand: async () => [],
  update: async () => null,
  setPublished: async () => null,
  replaceComposition: async () => replaceResult,
} satisfies CatalogRepository;

describe('Catalog (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    existingItem = null;
    detailItem = null;
    replaceResult = null;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController, CatalogController],
      providers: [
        { provide: getDrizzleToken(), useValue: { execute: async () => [] } },
        { provide: CATALOG_REPOSITORY, useValue: repository },
        CreateItem,
        GetItem,
        GetMenu,
        PublishMenu,
        ReplaceItemComposition,
        UpdateItem,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.useGlobalInterceptors(
      new RequestIdInterceptor(),
      new RequestLoggingInterceptor(),
    );
    app.useGlobalFilters(new AllExceptionsFilter());

    await app.init();
  });

  it('/healthz (GET)', () => {
    return request(app.getHttpServer())
      .get('/healthz')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('/readyz (GET)', () => {
    return request(app.getHttpServer())
      .get('/readyz')
      .expect(200)
      .expect({ status: 'ready' });
  });

  it('POST /items returns a stable validation error', async () => {
    const response = await request(app.getHttpServer())
      .post('/items')
      .set('x-request-id', 'test-123')
      .send({ brandId: 'b', name: '', currency: 'INR', priceMinor: -1 })
      .expect(400);

    expect(response.headers['x-request-id']).toBe('test-123');
    expect(response.body.error.requestId).toBe('test-123');
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([
      'name: Too small: expected string to have >=1 characters',
      'priceMinor: Too small: expected number to be >=0',
    ]);
  });

  it('GET /items/:id returns 404 for a missing item', () => {
    return request(app.getHttpServer()).get('/items/missing').expect(404);
  });

  it('GET /items/:id returns the composition', async () => {
    detailItem = makeDetail();

    const response = await request(app.getHttpServer())
      .get('/items/item_1')
      .expect(200);

    expect(response.body.variants).toEqual([
      { id: 'variant_1', name: 'Regular', priceMinor: 14900 },
    ]);
    expect(response.body.modifierGroups).toEqual([]);
  });

  it('PUT /items/:id/composition rejects invalid selection bounds', async () => {
    const response = await request(app.getHttpServer())
      .put('/items/item_1/composition')
      .send({
        version: 1,
        variants: [{ name: 'Regular', priceMinor: 14900 }],
        modifierGroups: [
          {
            name: 'Toppings',
            minSelections: 2,
            maxSelections: 1,
            required: false,
            modifiers: [{ name: 'Cheese', priceDeltaMinor: 5000 }],
          },
        ],
      })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PUT /items/:id/composition rejects a stale version', async () => {
    existingItem = makeItem();

    const response = await request(app.getHttpServer())
      .put('/items/item_1/composition')
      .send({
        version: 1,
        variants: [{ name: 'Regular', priceMinor: 14900 }],
        modifierGroups: [],
      })
      .expect(409);

    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('PUT /items/:id/composition returns the replaced item', async () => {
    replaceResult = makeDetail({ version: 2 });

    const response = await request(app.getHttpServer())
      .put('/items/item_1/composition')
      .send({
        version: 1,
        variants: [{ name: 'Regular', priceMinor: 14900 }],
        modifierGroups: [],
      })
      .expect(200);

    expect(response.body.version).toBe(2);
    expect(response.body.variants).toHaveLength(1);
  });

  afterEach(async () => {
    await app.close();
  });
});
