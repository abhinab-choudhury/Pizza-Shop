import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NotificationModule } from './notification.module.js';

async function bootstrap() {
  const app = await NestFactory.create(NotificationModule);
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? config.get('NOTIFICATION_PORT') ?? 3005);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('HTTP port must be an integer between 1 and 65535');
  }
  await app.listen(port);
}
void bootstrap();
