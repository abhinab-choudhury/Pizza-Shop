export type OpenApiObject = Record<string, unknown>;

/**
 * Zod emits reusable schemas as JSON Schema `definitions`. OpenAPI uses
 * `components.schemas` instead, so move them and rewrite their references.
 * Both the generator and the live Swagger endpoint need this transformation:
 * Swagger UI resolves `#/definitions/...` against the document root, where
 * Nest does not put those definitions.
 */
export function hoistDefinitions(node: unknown, components: OpenApiObject): void {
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

  if (typeof object.$ref === 'string' && object.$ref.startsWith('#/definitions/')) {
    object.$ref = object.$ref.replace('#/definitions/', '#/components/schemas/');
  }

  for (const value of Object.values(object)) {
    hoistDefinitions(value, components);
  }
}

export function assertValidRefs(node: unknown, schemas: Record<string, unknown>): void {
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

export function prepareOpenApiDocument<T>(document: T): T {
  const result = document as unknown as OpenApiObject;
  const components = (result.components ??= {}) as OpenApiObject;
  const schemas = (components.schemas ??= {}) as Record<string, unknown>;
  hoistDefinitions(result, schemas);
  assertValidRefs(result, schemas);
  return document;
}
