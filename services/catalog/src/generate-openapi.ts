import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getDrizzleToken } from '@nestjs/drizzle';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { stringify } from 'yaml';
import { CreateItem } from './application/create-item.js';
import { GetItem } from './application/get-item.js';
import { GetMenu } from './application/get-menu.js';
import { PublishMenu } from './application/publish-menu.js';
import { ReplaceItemComposition } from './application/replace-item-composition.js';
import { UpdateItem } from './application/update-item.js';
import { CatalogController } from './transport/http/catalog.controller.js';
import { HealthController } from './transport/http/health.controller.js';

const outputPath = fileURLToPath(
  new URL('../../../contracts/openapi/catalog.yaml', import.meta.url),
);
const outputDir = fileURLToPath(
  new URL('../../../contracts/openapi/', import.meta.url),
);

type OpenApiObject = Record<string, unknown>;

/**
 * Zod emits reusable schemas as JSON Schema `definitions`. OpenAPI uses
 * `components.schemas` instead, so move them and rewrite their references.
 */
function hoistDefinitions(
  node: unknown,
  components: Record<string, unknown>,
): void {
  if (!node || typeof node !== 'object') return;

  if (Array.isArray(node)) {
    for (const value of node) hoistDefinitions(value, components);
    return;
  }

  const object = node as OpenApiObject;
  const definitions = object.definitions;

  if (definitions && typeof definitions === 'object') {
    for (const [name, schema] of Object.entries(definitions)) {
      components[name] = schema;
      hoistDefinitions(schema, components);
    }
    delete object.definitions;
  }

  if (
    typeof object.$ref === 'string' &&
    object.$ref.startsWith('#/definitions/')
  ) {
    object.$ref = object.$ref.replace(
      '#/definitions/',
      '#/components/schemas/',
    );
  }

  for (const value of Object.values(object)) {
    hoistDefinitions(value, components);
  }
}

function assertValidRefs(
  node: unknown,
  schemas: Record<string, unknown>,
): void {
  if (!node || typeof node !== 'object') return;

  if (Array.isArray(node)) {
    for (const value of node) assertValidRefs(value, schemas);
    return;
  }

  const object = node as OpenApiObject;
  if ('definitions' in object) {
    throw new Error(`Unhoisted JSON Schema definitions in ${JSON.stringify(object).slice(0, 120)}`);
  }

  if (typeof object.$ref === 'string') {
    const name = object.$ref.split('/').pop();
    if (object.$ref.startsWith('#/components/schemas/') && (!name || !(name in schemas))) {
      throw new Error(`Unresolved schema reference: ${object.$ref}`);
    }
  }

  for (const value of Object.values(object)) {
    assertValidRefs(value, schemas);
  }
}

async function main(): Promise<void> {
  const useCases = [
    CreateItem,
    UpdateItem,
    PublishMenu,
    GetMenu,
    GetItem,
    ReplaceItemComposition,
  ];

  const moduleRef = await Test.createTestingModule({
    controllers: [CatalogController, HealthController],
    providers: [
      { provide: getDrizzleToken(), useValue: {} },
      ...useCases.map((token) => ({ provide: token, useValue: {} })),
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  await app.init();

  const config = new DocumentBuilder()
    .setOpenAPIVersion('3.1.0')
    .setTitle('Catalog API')
    .setDescription('HTTP contract for the Catalog service.')
    .setVersion('1.0.0')
    .addServer('http://localhost:3001')
    .build();

  const document = SwaggerModule.createDocument(app, config) as unknown as OpenApiObject;
  await app.close();

  const components = (document.components ??= {}) as OpenApiObject;
  const schemas = (components.schemas ??= {}) as Record<string, unknown>;
  hoistDefinitions(document, schemas);
  assertValidRefs(document, schemas);

  const header = [
    '# Generated from the Nest controllers and Zod schemas.',
    '# Run `pnpm --filter @kitchen/services generate:openapi` to refresh.',
    '',
  ].join('\n');

  await mkdir(outputDir, { recursive: true });
  await writeFile(outputPath, header + stringify(document, { lineWidth: 0 }), 'utf8');
  console.log(`Wrote ${outputPath}`);
}

await main();
