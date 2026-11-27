import { ConfigModule, ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './infrastructure/database/schema.js';
import { CatalogController } from './transport/http/catalog.controller.js';
import { HealthController } from './transport/http/health.controller.js';
import { CreateItem } from './application/create-item.js';
import { GetItem } from './application/get-item.js';
import { GetMenu } from './application/get-menu.js';
import { PublishMenu } from './application/publish-menu.js';
import { ReplaceItemComposition } from './application/replace-item-composition.js';
import { UpdateItem } from './application/update-item.js';
import { CATALOG_REPOSITORY } from './application/catalog.repository.js';
import { SqlCatalogRepository } from './infrastructure/sql/catalog.repository.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const connectionString =
          config.get<string>('CATALOG_POSTGRES_URL') ||
          config.get<string>('CATALOG_DATABASE_URL')
        if (!connectionString) {
          throw new Error('CATALOG_POSTGRES_URL is required');
        }
        return { drizzle, connection: connectionString, schema };
      },
    }),
  ],
  controllers: [CatalogController, HealthController],
  providers: [
    { provide: CATALOG_REPOSITORY, useClass: SqlCatalogRepository },
    CreateItem,
    GetItem,
    GetMenu,
    PublishMenu,
    ReplaceItemComposition,
    UpdateItem,
  ],
})
export class CatalogModule {}
