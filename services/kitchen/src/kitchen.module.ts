import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { KitchenController } from './kitchen.controller.js';
import { KitchenService } from './kitchen.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' })],
  controllers: [KitchenController],
  providers: [KitchenService],
})
export class KitchenModule {}
