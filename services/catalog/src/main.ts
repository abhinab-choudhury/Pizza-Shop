import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { CatalogModule } from './catalog.module.js';

async function bootstrap() {
  const app = await NestFactory.create(CatalogModule);
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? config.get('CATALOG_PORT') ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('HTTP port must be an integer between 1 and 65535');
  }
  await app.listen(port);
}
void bootstrap();
