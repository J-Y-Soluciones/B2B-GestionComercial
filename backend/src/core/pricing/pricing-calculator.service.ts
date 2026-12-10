// backend/src/core/pricing/pricing-calculator.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PricedItemInput {
  productId: string;
  supplierId?: string;
  quantity: number;
  priceTier: number;
}

export interface CalculatedLineItem {
  productId: string;
  supplierId?: string;
  internalCode: string;
  productName: string;
  isTaxable: boolean;
  quantity: number;
  priceTier: number;
  unitPrice: number;
  subtotal: number;
}

@Injectable()
export class PricingCalculatorService {
  constructor(private readonly prisma: PrismaService) {}

  async calculateItemsPricing(
    items: PricedItemInput[],
    options?: {
      overridePricesMap?: Map<string, number>;
      missingProductAsNotFound?: boolean;
    },
  ): Promise<{
    items: CalculatedLineItem[];
    grandTotal: number;
    hasTier3: boolean;
  }> {
    const productIds = [...new Set(items.map((i) => i.productId))];

    const productsInDb = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        priceTiers: true,
        quantityTiers: {
          where: { isActive: true },
          orderBy: { minQuantity: 'desc' },
        },
      },
    });

    const productMap = new Map(productsInDb.map((p) => [p.id, p]));

    let grandTotal = 0;
    let hasTier3 = false;

    const calculatedItems: CalculatedLineItem[] = items.map((item) => {
      const product = productMap.get(item.productId);

      if (!product) {
        const msg = `El producto con ID ${item.productId} no existe.`;
        throw options?.missingProductAsNotFound
          ? new NotFoundException(msg)
          : new BadRequestException(msg);
      }

      if (!product.isActive) {
        throw new BadRequestException(
          `El producto "${product.name}" se encuentra inactivo y no puede ser vendido.`,
        );
      }

      const tierConfig = product.priceTiers.find(
        (t) => t.tier === item.priceTier,
      );
      if (!tierConfig) {
        throw new BadRequestException(
          `El producto "${product.name}" no tiene configurado el nivel de precio ${item.priceTier}.`,
        );
      }

      if (item.priceTier === 3) {
        hasTier3 = true;
      }

      const baseTierPrice = Number(tierConfig.price);

      // Si existe precio pactado en proforma aprobada/vigente, respetarlo;
      // de lo contrario, evaluar escala por volumen activa
      let officialUnitPrice = baseTierPrice;
      if (options?.overridePricesMap?.has(item.productId)) {
        officialUnitPrice = options.overridePricesMap.get(item.productId)!;
      } else {
        const matchedVolumeTier = product.quantityTiers.find(
          (qt) =>
            item.quantity >= qt.minQuantity &&
            (qt.maxQuantity === null || item.quantity <= qt.maxQuantity),
        );
        const volumePrice = matchedVolumeTier
          ? Number(matchedVolumeTier.tierPrice)
          : null;
        if (volumePrice !== null && volumePrice < baseTierPrice) {
          officialUnitPrice = volumePrice;
        }
      }

      const subtotal = Number((officialUnitPrice * item.quantity).toFixed(2));
      grandTotal = Number((grandTotal + subtotal).toFixed(2));

      return {
        productId: item.productId,
        supplierId: item.supplierId,
        internalCode: product.internalCode,
        productName: product.name,
        isTaxable: product.isTaxable ?? true,
        quantity: item.quantity,
        priceTier: item.priceTier,
        unitPrice: officialUnitPrice,
        subtotal,
      };
    });

    return {
      items: calculatedItems,
      grandTotal,
      hasTier3,
    };
  }
}
