import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { NotificationController } from './notification.controller.js';
import { NotificationService } from './notification.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [NotificationController],
  providers: [NotificationService],
})
export class NotificationModule {}
