import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateItem } from '../../application/create-item.js';
import { GetItem } from '../../application/get-item.js';
import { GetMenu } from '../../application/get-menu.js';
import { PublishMenu } from '../../application/publish-menu.js';
import { ReplaceItemComposition } from '../../application/replace-item-composition.js';
import { UpdateItem } from '../../application/update-item.js';
import {
  brandIdSchema,
  compositionSchema,
  createItemSchema,
  itemIdExample,
  itemIdSchema,
  publishItemSchema,
  updateItemSchema,
  type CompositionBody,
  type CreateItemBody,
  type PublishItemBody,
  type UpdateItemBody,
} from './dto/item.schemas.js';
import {
  apiBadRequest,
  apiConflict,
  apiNotFound,
  catalogItemDetailResponseSchema,
  catalogItemResponseSchema,
  toOpenApiSchema,
} from './dto/response.schemas.js';

const itemDocument = toOpenApiSchema(catalogItemResponseSchema);
const itemDetailDocument = toOpenApiSchema(catalogItemDetailResponseSchema);
const itemIdDocument = toOpenApiSchema(itemIdSchema, 'input');
const brandIdDocument = toOpenApiSchema(brandIdSchema, 'input');

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(
    private readonly createItem: CreateItem,
    private readonly updateItem: UpdateItem,
    private readonly publishMenu: PublishMenu,
    private readonly getMenu: GetMenu,
    private readonly getItem: GetItem,
    private readonly replaceItemComposition: ReplaceItemComposition,
  ) {}

  @Get('menu')
  @ApiOperation({ summary: 'List menu items for a brand' })
  @ApiQuery({ name: 'brandId', required: true, schema: brandIdDocument })
  @ApiOkResponse({
    description: 'Menu items for the requested brand',
    schema: toOpenApiSchema(catalogItemResponseSchema.array()),
  })
  @ApiResponse(apiBadRequest)
  menu(@Query('brandId', { schema: brandIdSchema }) brandId: string) {
    return this.getMenu.run(brandId);
  }

  @Post('items')
  @ApiOperation({ summary: 'Create a menu item' })
  @ApiBody({ required: true, schema: toOpenApiSchema(createItemSchema, 'input') })
  @ApiCreatedResponse({ description: 'Created menu item', schema: itemDocument })
  @ApiResponse(apiBadRequest)
  create(@Body({ schema: createItemSchema }) body: CreateItemBody) {
    return this.createItem.run(body);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Update a menu item with optimistic concurrency' })
  @ApiParam({
    name: 'id',
    required: true,
    schema: itemIdDocument,
    example: itemIdExample,
  })
  @ApiBody({ required: true, schema: toOpenApiSchema(updateItemSchema, 'input') })
  @ApiOkResponse({ description: 'Updated menu item', schema: itemDocument })
  @ApiResponse(apiBadRequest)
  @ApiResponse(apiNotFound)
  @ApiResponse(apiConflict)
  update(
    @Param('id', { schema: itemIdSchema }) id: string,
    @Body({ schema: updateItemSchema }) body: UpdateItemBody,
  ) {
    const { version, ...changes } = body;
    return this.updateItem.run(id, version, changes);
  }

  @Post('items/:id/publish')
  @ApiOperation({ summary: 'Publish or unpublish a menu item' })
  @ApiParam({
    name: 'id',
    required: true,
    schema: itemIdDocument,
    example: itemIdExample,
  })
  @ApiBody({ required: true, schema: toOpenApiSchema(publishItemSchema, 'input') })
  @ApiOkResponse({ description: 'Updated menu item', schema: itemDocument })
  @ApiResponse(apiBadRequest)
  @ApiResponse(apiNotFound)
  @ApiResponse(apiConflict)
  publish(
    @Param('id', { schema: itemIdSchema }) id: string,
    @Body({ schema: publishItemSchema }) body: PublishItemBody,
  ) {
    return this.publishMenu.run(id, body.version, body.published);
  }

  @Get('items/:id')
  @ApiOperation({ summary: 'Get a menu item with its composition' })
  @ApiParam({
    name: 'id',
    required: true,
    schema: itemIdDocument,
    example: itemIdExample,
  })
  @ApiOkResponse({
    description: 'Menu item with variants and modifier groups',
    schema: itemDetailDocument,
  })
  @ApiResponse(apiNotFound)
  item(@Param('id', { schema: itemIdSchema }) id: string) {
    return this.getItem.run(id);
  }

  @Put('items/:id/composition')
  @ApiOperation({
    summary: 'Replace variants and modifier groups in one transaction',
  })
  @ApiParam({
    name: 'id',
    required: true,
    schema: itemIdDocument,
    example: itemIdExample,
  })
  @ApiBody({ required: true, schema: toOpenApiSchema(compositionSchema, 'input') })
  @ApiOkResponse({
    description: 'Menu item with variants and modifier groups',
    schema: itemDetailDocument,
  })
  @ApiResponse(apiBadRequest)
  @ApiResponse(apiNotFound)
  @ApiResponse(apiConflict)
  replaceComposition(
    @Param('id', { schema: itemIdSchema }) id: string,
    @Body({ schema: compositionSchema }) body: CompositionBody,
  ) {
    const { version, ...composition } = body;
    return this.replaceItemComposition.run(id, version, composition);
  }
}
