import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service.js';
import { Prisma, ReturnCondition } from '@prisma/client';
import type { CreateSaleReturnDto } from '../dtos/create-sale-return.dto.js';

@Injectable()
export class SaleReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.saleReturn.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        sale: {
          select: {
            id: true,
            code: true,
            invoice: { select: { fullCode: true, type: true } },
          },
        },
        customer: { select: { id: true, name: true, documentNumber: true } },
        processedBy: { select: { id: true, email: true } },
        items: {
          include: {
            product: { select: { id: true, internalCode: true, name: true } },
            supplier: { select: { id: true, name: true } },
          },
        },
        voucher: true,
      },
    });
  }

  async findActiveVouchers(customerId?: string) {
    return this.prisma.creditVoucher.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
        ...(customerId ? { customerId } : {}),
      },
      include: {
        customer: { select: { id: true, name: true, documentNumber: true } },
        saleReturn: { select: { id: true, code: true, reason: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async redeemVoucher(code: string, saleId?: string) {
    const voucher = await this.prisma.creditVoucher.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!voucher) {
      throw new NotFoundException(`El vale ${code} no existe.`);
    }
    if (voucher.status !== 'ACTIVE') {
      throw new BadRequestException(
        `El vale ${code} ya fue utilizado o expiró.`,
      );
    }
    if (voucher.expiresAt < new Date()) {
      await this.prisma.creditVoucher.update({
        where: { id: voucher.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException(`El vale ${code} se encuentra vencido.`);
    }

    return this.prisma.creditVoucher.update({
      where: { id: voucher.id },
      data: {
        status: 'REDEEMED',
        redeemedAt: new Date(),
        ...(saleId ? { redeemedSaleId: saleId } : {}),
      },
    });
  }

  async createReturn(saleId: string, dto: CreateSaleReturnDto, userId: string) {
    const MAX_RETRIES = 3;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        return await this.executeCreateReturnTx(saleId, dto, userId);
      } catch (error: unknown) {
        const isUniqueCollision =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002';

        if (isUniqueCollision && attempt < MAX_RETRIES) {
          continue;
        }
        throw error;
      }
    }

    throw new BadRequestException(
      'No se pudo generar un correlativo único para la devolución. Intente nuevamente.',
    );
  }

  private async executeCreateReturnTx(
    saleId: string,
    dto: CreateSaleReturnDto,
    userId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id: saleId },
        include: {
          details: { include: { product: true } },
          returns: { include: { items: true } },
        },
      });

      if (!sale) {
        throw new NotFoundException('La venta original no existe.');
      }

      if (sale.notes?.includes('[ANULADA]')) {
        throw new BadRequestException(
          'No se pueden registrar devoluciones sobre una venta anulada.',
        );
      }

      // Calcular cantidades ya devueltas previamente por producto+proveedor
      const alreadyReturnedMap = new Map<string, number>();
      for (const prevReturn of sale.returns) {
        for (const retItem of prevReturn.items) {
          const key = `${retItem.productId}_${retItem.supplierId}`;
          alreadyReturnedMap.set(
            key,
            (alreadyReturnedMap.get(key) ?? 0) + retItem.quantity,
          );
        }
      }

      let totalRefund = 0;
      const preparedItems: Array<{
        productId: string;
        supplierId: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        condition: ReturnCondition;
      }> = [];

      for (const reqItem of dto.items) {
        const soldDetail = sale.details.find(
          (d) =>
            d.productId === reqItem.productId &&
            d.supplierId === reqItem.supplierId,
        );

        if (!soldDetail) {
          throw new BadRequestException(
            'Uno de los productos seleccionados no pertenece a esta venta o proveedor.',
          );
        }

        const key = `${reqItem.productId}_${reqItem.supplierId}`;
        const previouslyReturned = alreadyReturnedMap.get(key) ?? 0;
        const maxReturnable = soldDetail.quantity - previouslyReturned;

        if (reqItem.quantity > maxReturnable) {
          throw new BadRequestException(
            `Cantidad excedida para "${soldDetail.product.name}". Máximo devolvible: ${maxReturnable} u.`,
          );
        }

        const unitPrice = Number(soldDetail.unitPrice);
        const subtotal = Number((unitPrice * reqItem.quantity).toFixed(2));
        totalRefund = Number((totalRefund + subtotal).toFixed(2));

        preparedItems.push({
          productId: reqItem.productId,
          supplierId: reqItem.supplierId,
          quantity: reqItem.quantity,
          unitPrice,
          subtotal,
          condition: dto.condition,
        });

        // Actualizar inventario según condición:
        // GOOD_CONDITION -> stock vendible | DEFECTIVE -> guaranteeStock
        if (dto.condition === ReturnCondition.GOOD_CONDITION) {
          await tx.supplierProductStock.updateMany({
            where: {
              productId: reqItem.productId,
              supplierId: reqItem.supplierId,
            },
            data: { stock: { increment: reqItem.quantity } },
          });
        } else {
          await tx.supplierProductStock.updateMany({
            where: {
              productId: reqItem.productId,
              supplierId: reqItem.supplierId,
            },
            data: { guaranteeStock: { increment: reqItem.quantity } },
          });
        }
      }

      const year = new Date().getFullYear();
      const lastReturn = await tx.saleReturn.findFirst({
        where: { code: { startsWith: `DEV-${year}-` } },
        orderBy: { code: 'desc' },
        select: { code: true },
      });
      const lastReturnSeq = lastReturn
        ? Number(lastReturn.code.split('-').pop() || 0)
        : 0;
      const returnCode = `DEV-${year}-${String(lastReturnSeq + 1).padStart(4, '0')}`;

      const shouldGenerateVoucher = dto.generateVoucher ?? true;

      const createdReturn = await tx.saleReturn.create({
        data: {
          code: returnCode,
          saleId: sale.id,
          customerId: sale.customerId,
          processedById: userId,
          condition: dto.condition,
          reason: dto.reason.trim(),
          totalRefund: new Prisma.Decimal(totalRefund),
          items: {
            create: preparedItems.map((i) => ({
              productId: i.productId,
              supplierId: i.supplierId,
              quantity: i.quantity,
              unitPrice: new Prisma.Decimal(i.unitPrice),
              subtotal: new Prisma.Decimal(i.subtotal),
              condition: i.condition,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: { select: { internalCode: true, name: true } },
              supplier: { select: { name: true } },
            },
          },
          customer: { select: { id: true, name: true, documentNumber: true } },
        },
      });

      let createdVoucher = null;
      if (shouldGenerateVoucher && totalRefund > 0) {
        const lastVoucher = await tx.creditVoucher.findFirst({
          where: { code: { startsWith: `VALE-${year}-` } },
          orderBy: { code: 'desc' },
          select: { code: true },
        });
        const lastVoucherSeq = lastVoucher
          ? Number(lastVoucher.code.split('-').pop() || 0)
          : 0;
        const voucherCode = `VALE-${year}-${String(lastVoucherSeq + 1).padStart(4, '0')}`;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 90); // Vigencia 90 días

        createdVoucher = await tx.creditVoucher.create({
          data: {
            code: voucherCode,
            saleReturnId: createdReturn.id,
            customerId: sale.customerId,
            amount: new Prisma.Decimal(totalRefund),
            expiresAt,
          },
        });
      }

      return {
        ...createdReturn,
        voucher: createdVoucher,
      };
    });
  }
}
