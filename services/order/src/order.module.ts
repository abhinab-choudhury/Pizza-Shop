import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { OrderController } from './order.controller.js';
import { OrderService } from './order.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule {}
