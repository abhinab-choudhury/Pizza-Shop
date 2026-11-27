import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { CatalogModule } from './catalog.module.js';
import { AllExceptionsFilter } from './transport/http/filters/all-exceptions.filter.js';
import { RequestIdInterceptor } from './transport/http/interceptors/request-id.interceptor.js';
import { RequestLoggingInterceptor } from './transport/http/interceptors/request-logging.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(CatalogModule);

  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalInterceptors(
    new RequestIdInterceptor(),
    new RequestLoggingInterceptor(),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? config.get('CATALOG_PORT') ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('HTTP port must be an integer between 1 and 65535');
  }
  await app.listen(port);
}
void bootstrap();
