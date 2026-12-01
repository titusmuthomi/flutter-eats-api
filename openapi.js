// OpenAPI 3.0 description of the API, served at GET /openapi.json.
const recipeProps = {
  name: { type: 'string', maxLength: 120 },
  image: { type: 'string', format: 'uri' },
  totalTime: { type: 'string', example: '45 min' },
  rating: { type: 'number', minimum: 0, maximum: 5 },
  category: { type: 'string', default: 'uncategorized' },
  ingredients: { type: 'array', items: { type: 'string' } },
};
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const err = (d) => ({ description: d, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });
const recipeRes = (d) => ({ description: d, content: { 'application/json': { schema: { $ref: '#/components/schemas/Recipe' } } } });
const body = () => ({ required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RecipeInput' }} } });
const q = (name, type, description) => ({ name, in: 'query', schema: { type }, description });

module.exports = {
  openapi: '3.0.3',
  info: { title: 'Flutter Eats API', version: '1.0.0', description: 'Recipes API for the flutter_eats app.' },
  paths: {
    '/health': { get: { summary: 'Liveness check', responses: { 200: { description: 'OK' } } } },
    '/openapi.json': { get: { summary: 'This document', responses: { 200: { description: 'OpenAPI document' } } } },
    '/feeds/list': {
      get: {
        summary: 'Flutter-compatible recipe feed',
        parameters: [q('q', 'string', 'Name/ingredient search'), q('sort', 'string', 'Sort key, prefix - for descending'), q('limit', 'integer', 'Max items (1-1000)')],
        responses: { 200: { description: '{ feed: [{ content: { details } }] }' }, 400: err('Bad query') },
      },
    },
    '/recipes': {
      get: {
        summary: 'List recipes',
        parameters: [q('q', 'string', 'Name/ingredient search'), q('category', 'string'), q('minRating', 'number'), q('maxTime', 'integer', 'Max minutes'),
          q('sort', 'string', 'name|rating|totalTime|createdAt, prefix - for descending'), q('page', 'integer'), q('limit', 'integer', '1-100, default 10')],
        responses: { 200: { description: '{ data: Recipe[], meta: { total, page, limit, pages } }' }, 400: err('Bad query') },
      },
      post: { summary: 'Create recipe', requestBody: body(), responses: { 201: recipeRes('Created'), 400: err('Validation failed') } },
    },
    '/recipes/{id}': {
      parameters: [idParam],
      get: { summary: 'Get recipe', responses: { 200: recipeRes('OK'), 404: err('Not found') } },
      put: { summary: 'Replace recipe', requestBody: body(), responses: { 200: recipeRes('OK'), 400: err('Validation failed'), 404: err('Not found') } },
      patch: { summary: 'Partially update recipe', requestBody: body(), responses: { 200: recipeRes('OK'), 400: err('Validation failed'), 404: err('Not found') } },
      delete: { summary: 'Delete recipe', responses: { 204: { description: 'Deleted' }, 404: err('Not found') } },
    },
  },
  components: {
    schemas: {
      RecipeInput: { type: 'object', required: ['name', 'image', 'totalTime', 'rating'], properties: recipeProps, additionalProperties: false },
      Recipe: { allOf: [{ $ref: '#/components/schemas/RecipeInput' }, { type: 'object', properties: { id: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } }] },
      Error: { type: 'object', properties: { error: { type: 'object', properties: { status: { type: 'integer' }, message: { type: 'string' }, details: { type: 'array', items: { type: 'string' } } } } } },
    },
  },
};
