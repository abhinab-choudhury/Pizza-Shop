import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { ApiOkResponse, ApiResponse, ApiTags } from '@nestjs/swagger';
import { sql } from 'drizzle-orm';
import type { CatalogDatabase } from '../../infrastructure/database/pool.js';
import {
  apiServiceUnavailable,
  healthResponseSchema,
  readyResponseSchema,
  toOpenApiSchema,
} from './dto/response.schemas.js';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(@InjectDrizzle() private readonly db: CatalogDatabase) {}

  @Get('healthz')
  @ApiOkResponse({
    description: 'Process is alive',
    schema: toOpenApiSchema(healthResponseSchema),
  })
  healthz() {
    return { status: 'ok' };
  }

  @Get('readyz')
  @ApiOkResponse({
    description: 'Database is reachable',
    schema: toOpenApiSchema(readyResponseSchema),
  })
  @ApiResponse(apiServiceUnavailable)
  async readyz() {
    try {
      await this.db.execute(sql`select 1`);
      return { status: 'ready' };
    } catch {
      throw new ServiceUnavailableException('Database is not ready');
    }
  }
}
