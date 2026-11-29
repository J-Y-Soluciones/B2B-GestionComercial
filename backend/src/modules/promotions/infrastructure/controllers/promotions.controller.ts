import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PromotionsService } from '../../application/services/promotions.service.js';
import {
  UpsertProductQuantityTiersDto,
  TogglePromotionSwitchDto,
} from '../../application/dtos/upsert-quantity-tiers.dto.js';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../auth/infrastructure/guards/roles.guard.js';
import { Roles } from '../../../auth/infrastructure/decorators/roles.decorator.js';
import { Role } from '@prisma/client';

@Controller('promotions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER)
  getAll() {
    return this.promotionsService.getAllConfiguredPromotions();
  }

  @Post('tiers')
  @Roles(Role.ADMIN, Role.MANAGER)
  upsertTiers(@Body() dto: UpsertProductQuantityTiersDto) {
    return this.promotionsService.upsertProductTiers(dto);
  }

  @Patch('global-switch')
  @Roles(Role.ADMIN, Role.MANAGER)
  toggleGlobal(@Body() dto: TogglePromotionSwitchDto) {
    return this.promotionsService.toggleGlobalPilotSwitch(dto.isActive);
  }

  @Patch('product/:productId/switch')
  @Roles(Role.ADMIN, Role.MANAGER)
  toggleProduct(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Body() dto: TogglePromotionSwitchDto,
  ) {
    return this.promotionsService.toggleProductSwitch(productId, dto.isActive);
  }

  @Get('simulate')
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER)
  simulate(
    @Query('productId', new ParseUUIDPipe()) productId: string,
    @Query('quantity') quantity: string,
    @Query('basePrice') basePrice: string,
  ) {
    return this.promotionsService.resolveVolumePrice(
      productId,
      Math.max(1, parseInt(quantity || '1', 10)),
      Math.max(0, parseFloat(basePrice || '0')),
    );
  }
}
