// backend/src/modules/prospects/prospects.module.ts
import { Module } from '@nestjs/common';
import { ProspectsController } from './infrastructure/controllers/prospects.controller.js';
import { ProspectsService } from './application/services/prospects.service.js';

@Module({
  controllers: [ProspectsController],
  providers: [ProspectsService],
  exports: [ProspectsService],
})
export class ProspectsModule {}
