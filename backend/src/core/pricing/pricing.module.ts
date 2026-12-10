// backend/src/core/pricing/pricing.module.ts
import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PricingCalculatorService } from './pricing-calculator.service.js';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [PricingCalculatorService],
  exports: [PricingCalculatorService],
})
export class PricingModule {}
