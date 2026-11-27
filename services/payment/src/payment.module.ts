import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller.js';
import { PaymentService } from './payment.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [PaymentController],
  providers: [PaymentService],
})
export class PaymentModule {}
