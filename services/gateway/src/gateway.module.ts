import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { GatewayController } from './gateway.controller.js';
import { GatewayService } from './gateway.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [GatewayController],
  providers: [GatewayService],
})
export class GatewayModule {}
