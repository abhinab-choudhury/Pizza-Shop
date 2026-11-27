import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
