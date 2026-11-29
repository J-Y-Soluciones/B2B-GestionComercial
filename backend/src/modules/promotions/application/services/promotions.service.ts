import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service.js';
import { Prisma } from '@prisma/client';
import type { UpsertProductQuantityTiersDto } from '../dtos/upsert-quantity-tiers.dto.js';

@Injectable()
export class PromotionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllConfiguredPromotions() {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        internalCode: true,
        name: true,
        category: true,
        brand: true,
        priceTiers: {
          orderBy: { tier: 'asc' },
          select: { tier: true, price: true },
        },
        quantityTiers: {
          orderBy: { minQuantity: 'asc' },
          select: {
            id: true,
            minQuantity: true,
            maxQuantity: true,
            tierPrice: true,
            isActive: true,
          },
        },
      },
    });

    const totalTiers = await this.prisma.productQuantityTier.count();
    const activeTiers = await this.prisma.productQuantityTier.count({
      where: { isActive: true },
    });

    return {
      pilotActive: activeTiers > 0,
      stats: {
        totalProducts: products.length,
        configuredProducts: products.filter((p) => p.quantityTiers.length > 0)
          .length,
        totalRules: totalTiers,
        activeRules: activeTiers,
      },
      products,
    };
  }

  async upsertProductTiers(dto: UpsertProductQuantityTiersDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: { priceTiers: true },
    });

    if (!product) {
      throw new NotFoundException('El repuesto especificado no existe.');
    }

    // Validar rangos sin solapamiento
    const sorted = [...dto.tiers].sort((a, b) => a.minQuantity - b.minQuantity);
    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i];
      if (curr.maxQuantity != null && curr.maxQuantity < curr.minQuantity) {
        throw new BadRequestException(
          `El rango ${curr.minQuantity} - ${curr.maxQuantity} es inválido: la cantidad máxima debe ser mayor o igual a la mínima.`,
        );
      }
      if (i > 0) {
        const prev = sorted[i - 1];
        if (prev.maxQuantity == null || curr.minQuantity <= prev.maxQuantity) {
          throw new BadRequestException(
            `Los rangos de cantidad se cruzan entre sí (desde ${curr.minQuantity} unidades).`,
          );
        }
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.productQuantityTier.deleteMany({
        where: { productId: dto.productId },
      });

      if (sorted.length > 0) {
        await tx.productQuantityTier.createMany({
          data: sorted.map((t) => ({
            productId: dto.productId,
            minQuantity: t.minQuantity,
            maxQuantity: t.maxQuantity ?? null,
            tierPrice: new Prisma.Decimal(t.tierPrice),
            isActive: t.isActive,
          })),
        });
      }

      return tx.product.findUnique({
        where: { id: dto.productId },
        include: {
          priceTiers: { orderBy: { tier: 'asc' } },
          quantityTiers: { orderBy: { minQuantity: 'asc' } },
        },
      });
    });
  }

  async toggleProductSwitch(productId: string, isActive: boolean) {
    const count = await this.prisma.productQuantityTier.count({
      where: { productId },
    });
    if (count === 0) {
      throw new BadRequestException(
        'Este producto aún no tiene escalas de descuento configuradas.',
      );
    }

    await this.prisma.productQuantityTier.updateMany({
      where: { productId },
      data: { isActive },
    });

    return { productId, isActive, updated: count };
  }

  async toggleGlobalPilotSwitch(isActive: boolean) {
    const res = await this.prisma.productQuantityTier.updateMany({
      data: { isActive },
    });
    return { pilotActive: isActive, updatedRules: res.count };
  }

  /**
   * Simulador y resolvedor de precio por volumen:
   * Devuelve el precio aplicable si existe una regla activa para la cantidad solicitada.
   */
  async resolveVolumePrice(
    productId: string,
    quantity: number,
    fallbackUnitPrice: number,
  ) {
    const activeTiers = await this.prisma.productQuantityTier.findMany({
      where: {
        productId,
        isActive: true,
        minQuantity: { lte: quantity },
      },
      orderBy: { minQuantity: 'desc' },
    });

    const matched = activeTiers.find(
      (t) => t.maxQuantity === null || quantity <= t.maxQuantity,
    );

    if (!matched) {
      return {
        applied: false,
        unitPrice: fallbackUnitPrice,
        discountPerUnit: 0,
        rule: null,
      };
    }

    const promoPrice = Number(matched.tierPrice);
    const effectivePrice =
      promoPrice < fallbackUnitPrice ? promoPrice : fallbackUnitPrice;

    return {
      applied: promoPrice < fallbackUnitPrice,
      unitPrice: effectivePrice,
      discountPerUnit: Number((fallbackUnitPrice - effectivePrice).toFixed(2)),
      rule: {
        id: matched.id,
        minQuantity: matched.minQuantity,
        maxQuantity: matched.maxQuantity,
        tierPrice: promoPrice,
      },
    };
  }
}
