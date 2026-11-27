import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { OrderModule } from './order.module.js';

async function bootstrap() {
  const app = await NestFactory.create(OrderModule);
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? config.get('ORDER_PORT') ?? 3002);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('HTTP port must be an integer between 1 and 65535');
  }
  await app.listen(port);
}
void bootstrap();
