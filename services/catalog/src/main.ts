import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CatalogModule } from './catalog.module.js';
import { prepareOpenApiDocument } from './openapi.js';
import { AllExceptionsFilter } from './transport/http/filters/all-exceptions.filter.js';
import { RequestIdInterceptor } from './transport/http/interceptors/request-id.interceptor.js';
import { RequestLoggingInterceptor } from './transport/http/interceptors/request-logging.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(CatalogModule);

  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalInterceptors(new RequestIdInterceptor(), new RequestLoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? config.get('CATALOG_PORT') ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('HTTP port must be an integer between 1 and 65535');
  }

  if (config.get('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setOpenAPIVersion('3.1.0')
      .setTitle('Catalog API')
      .setDescription('HTTP contract for the Catalog service.')
      .setVersion('1.0.0')
      .addServer(`http://localhost:${port}`)
      .build();
    const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('', app, documentFactory, {
      jsonDocumentUrl: 'openapi.json',
      yamlDocumentUrl: 'openapi.yaml',
      customSiteTitle: 'Catalog API docs',
      patchDocumentOnRequest: (_request, _response, document) => prepareOpenApiDocument(document),
    });
  }

  await app.listen(port);
}
void bootstrap();
