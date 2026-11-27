import { describe, expect, it } from 'vitest';
import { type OpenApiObject, prepareOpenApiDocument } from './openapi.js';

function documentWithSchema(schema: OpenApiObject): OpenApiObject {
  return {
    openapi: '3.1.0',
    paths: {
      '/items/{id}': {
        get: {
          responses: {
            '200': {
              description: 'ok',
              content: {
                'application/json': { schema },
              },
            },
          },
        },
      },
    },
  };
}

function responseSchema(document: OpenApiObject): OpenApiObject {
  const paths = document.paths as OpenApiObject;
  const itemPath = paths['/items/{id}'] as OpenApiObject;
  const get = itemPath.get as OpenApiObject;
  const responses = get.responses as OpenApiObject;
  const ok = responses['200'] as OpenApiObject;
  const content = ok.content as OpenApiObject;
  const json = content['application/json'] as OpenApiObject;
  return json.schema as OpenApiObject;
}

describe('prepareOpenApiDocument', () => {
  it('hoists nested definitions and rewrites refs for Swagger UI', () => {
    const document = documentWithSchema({
      type: 'array',
      items: {
        $ref: '#/definitions/CatalogItem',
        definitions: {
          CatalogItem: {
            type: 'object',
            properties: { id: { type: 'string' } },
          },
        },
      },
    });

    const result = prepareOpenApiDocument(document);
    const components = result.components as OpenApiObject;
    const schemas = components.schemas as OpenApiObject;
    const items = responseSchema(result).items as OpenApiObject;

    expect(schemas.CatalogItem).toEqual({
      type: 'object',
      properties: { id: { type: 'string' } },
    });
    expect(items.$ref).toBe('#/components/schemas/CatalogItem');
    expect(items).not.toHaveProperty('definitions');
  });

  it('rejects refs that cannot resolve', () => {
    const document = documentWithSchema({ $ref: '#/definitions/Missing' });

    expect(() => prepareOpenApiDocument(document)).toThrow(
      'Unresolved schema reference: #/components/schemas/Missing',
    );
  });
});
