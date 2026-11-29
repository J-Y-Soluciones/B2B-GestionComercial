import { Module } from '@nestjs/common';
import { PromotionsController } from './infrastructure/controllers/promotions.controller.js';
import { PromotionsService } from './application/services/promotions.service.js';
import { PrismaModule } from '../../core/prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [PromotionsController],
  providers: [PromotionsService],
  exports: [PromotionsService],
})
export class PromotionsModule {}
