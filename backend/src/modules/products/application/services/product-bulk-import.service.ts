// backend/src/modules/products/application/services/product-bulk-import.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PrismaService } from '../../../../core/prisma/prisma.service.js';

export interface BulkImportRowError {
  row: number;
  internalCode?: string;
  message: string;
}

export interface BulkImportResult {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  errors: BulkImportRowError[];
}

@Injectable()
export class ProductBulkImportService {
  constructor(private readonly prisma: PrismaService) {}

  async generateTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Productos');

    sheet.columns = [
      { header: 'Código Interno*', key: 'internalCode', width: 18 },
      { header: 'Código de Barras', key: 'barcode', width: 18 },
      { header: 'Nombre del Repuesto*', key: 'name', width: 32 },
      { header: 'Marca*', key: 'brand', width: 18 },
      { header: 'Categoría*', key: 'category', width: 22 },
      { header: 'Facturable (SI/NO)', key: 'isTaxable', width: 18 },
      { header: 'Stock Mínimo', key: 'minStock', width: 14 },
      { header: 'Precio 1 (Mostrador)*', key: 'tier1Price', width: 22 },
      { header: 'Precio 2 (Taller)', key: 'tier2Price', width: 18 },
      { header: 'Precio 3 (Mayorista)', key: 'tier3Price', width: 20 },
      { header: 'RUC Proveedor', key: 'supplierRuc', width: 16 },
      { header: 'SKU Proveedor', key: 'supplierSku', width: 16 },
      { header: 'Stock Inicial', key: 'stock', width: 14 },
      { header: 'Costo Compra', key: 'costPrice', width: 14 },
    ];

    // Estilo del encabezado
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF065F46' },
    };

    // Fila de ejemplo
    sheet.addRow({
      internalCode: 'FLT-001',
      barcode: '7751234567890',
      name: 'Filtro de Aceite Bosch',
      brand: 'Bosch',
      category: 'Filtros & Lubricantes',
      isTaxable: 'SI',
      minStock: 5,
      tier1Price: 35.0,
      tier2Price: 30.0,
      tier3Price: 25.0,
      supplierRuc: '20123456789',
      supplierSku: 'BSC-F001',
      stock: 20,
      costPrice: 18.5,
    });

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  async importFromExcel(fileBuffer: Buffer): Promise<BulkImportResult> {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('El archivo Excel está vacío.');
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer as unknown as ExcelJS.Buffer);

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('El archivo Excel no contiene hojas.');
    }

    const normalizeHeader = (h: string): string =>
      h
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // quitar tildes
        .replace(/[*]/g, '') // quitar asteriscos de obligatorio
        .replace(/\s+/g, ' ')
        .trim();

    const headerAliases: Record<string, string> = {
      // Español
      'codigo interno': 'internalCode',
      'codigo de barras': 'barcode',
      'nombre del repuesto': 'name',
      nombre: 'name',
      marca: 'brand',
      categoria: 'category',
      'facturable (si/no)': 'isTaxable',
      facturable: 'isTaxable',
      'stock minimo': 'minStock',
      'precio 1 (mostrador)': 'tier1Price',
      'precio 1': 'tier1Price',
      'precio 2 (taller)': 'tier2Price',
      'precio 2': 'tier2Price',
      'precio 3 (mayorista)': 'tier3Price',
      'precio 3': 'tier3Price',
      'ruc proveedor': 'supplierRuc',
      'sku proveedor': 'supplierSku',
      'stock inicial': 'stock',
      stock: 'stock',
      'costo compra': 'costPrice',
      costo: 'costPrice',
      // Compatibilidad inglés
      internalcode: 'internalCode',
      barcode: 'barcode',
      name: 'name',
      brand: 'brand',
      category: 'category',
      istaxable: 'isTaxable',
      minstock: 'minStock',
      tier1price: 'tier1Price',
      tier2price: 'tier2Price',
      tier3price: 'tier3Price',
      supplierruc: 'supplierRuc',
      suppliersku: 'supplierSku',
      costprice: 'costPrice',
    };

    const headers: string[] = [];
    sheet.getRow(1).eachCell((cell, colNumber) => {
      const normalized = normalizeHeader(String(cell.value ?? ''));
      headers[colNumber] =
        headerAliases[normalized] ?? String(cell.value ?? '').trim();
    });

    const requiredHeaders: Record<string, string> = {
      internalCode: 'Código Interno*',
      name: 'Nombre del Repuesto*',
      brand: 'Marca*',
      category: 'Categoría*',
      tier1Price: 'Precio 1 (Mostrador)*',
    };
    for (const [key, label] of Object.entries(requiredHeaders)) {
      if (!headers.includes(key)) {
        throw new BadRequestException(
          `Falta la columna obligatoria "${label}" en la primera fila del Excel.`,
        );
      }
    }

    // Precargar proveedores por RUC para evitar consultas N+1
    const suppliers = await this.prisma.supplier.findMany({
      select: { id: true, ruc: true },
    });
    const supplierByRuc = new Map(
      suppliers.map((s) => [String(s.ruc ?? '').trim(), s.id]),
    );

    const errors: BulkImportRowError[] = [];
    let createdCount = 0;
    let updatedCount = 0;
    let totalRows = 0;

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const raw: Record<string, unknown> = {};
      let hasValues = false;

      row.eachCell((cell, colNumber) => {
        const key = headers[colNumber];
        if (!key) return;
        const val = cell.value;
        if (val !== null && val !== undefined && String(val).trim() !== '') {
          hasValues = true;
        }
        raw[key] =
          typeof val === 'object' && val !== null && 'result' in val
            ? (val as { result: unknown }).result
            : val;
      });

      if (!hasValues) continue;
      totalRows++;

      const internalCode = String(raw['internalCode'] ?? '')
        .trim()
        .toUpperCase();
      const barcode = raw['barcode'] ? String(raw['barcode']).trim() : null;
      const name = String(raw['name'] ?? '').trim();
      const brand = String(raw['brand'] ?? '').trim();
      const category = String(raw['category'] ?? '').trim();
      const rawTaxable = String(raw['isTaxable'] ?? 'SI')
        .trim()
        .toUpperCase();
      const isTaxable = !['NO', 'FALSE', '0'].includes(rawTaxable);
      const minStock =
        raw['minStock'] !== undefined ? Number(raw['minStock']) : 5;

      const tier1Price = Number(raw['tier1Price']);
      const tier2Price =
        raw['tier2Price'] !== undefined && raw['tier2Price'] !== ''
          ? Number(raw['tier2Price'])
          : tier1Price;
      const tier3Price =
        raw['tier3Price'] !== undefined && raw['tier3Price'] !== ''
          ? Number(raw['tier3Price'])
          : tier2Price;

      if (!internalCode || !name || !brand || !category) {
        errors.push({
          row: rowNumber,
          internalCode: internalCode || undefined,
          message:
            'internalCode, name, brand y category son campos obligatorios.',
        });
        continue;
      }

      if (Number.isNaN(tier1Price) || tier1Price < 0) {
        errors.push({
          row: rowNumber,
          internalCode,
          message: 'tier1Price debe ser un número válido mayor o igual a 0.',
        });
        continue;
      }

      const supplierRuc = raw['supplierRuc']
        ? String(raw['supplierRuc']).trim()
        : '';
      let supplierId = supplierRuc
        ? (supplierByRuc.get(supplierRuc) ?? null)
        : null;

      const stock = raw['stock'] !== undefined ? Number(raw['stock']) : 0;
      const costPrice =
        raw['costPrice'] !== undefined ? Number(raw['costPrice']) : 0;
      const supplierSku = raw['supplierSku']
        ? String(raw['supplierSku']).trim()
        : null;

      try {
        await this.prisma.$transaction(async (tx) => {
          const existing = await tx.product.findUnique({
            where: { internalCode },
            select: { id: true },
          });

          const product = existing
            ? await tx.product.update({
                where: { id: existing.id },
                data: {
                  barcode,
                  name,
                  brand,
                  category,
                  isTaxable,
                  minStock: Number.isNaN(minStock) ? 5 : minStock,
                  isActive: true,
                },
              })
            : await tx.product.create({
                data: {
                  internalCode,
                  barcode,
                  name,
                  brand,
                  category,
                  isTaxable,
                  minStock: Number.isNaN(minStock) ? 5 : minStock,
                  isActive: true,
                },
              });

          // Upsert niveles de precio 1, 2 y 3
          const tiers = [
            { tier: 1, price: tier1Price },
            {
              tier: 2,
              price: Number.isNaN(tier2Price) ? tier1Price : tier2Price,
            },
            {
              tier: 3,
              price: Number.isNaN(tier3Price) ? tier2Price : tier3Price,
            },
          ];

          for (const t of tiers) {
            await tx.priceTier.upsert({
              where: {
                productId_tier: {
                  productId: product.id,
                  tier: t.tier,
                },
              },
              update: { price: t.price },
              create: {
                productId: product.id,
                tier: t.tier,
                price: t.price,
              },
            });
          }

          // Crear proveedor automáticamente si se indicó un RUC que no existe aún
          if (supplierRuc && !supplierId) {
            const newSupplier = await tx.supplier.upsert({
              where: { ruc: supplierRuc },
              update: {},
              create: {
                ruc: supplierRuc,
                name: `Proveedor ${supplierRuc}`, // Provisional hasta completar razón social
              },
              select: { id: true },
            });
            supplierId = newSupplier.id;
            supplierByRuc.set(supplierRuc, supplierId);
          }

          // Upsert stock si se especificó proveedor válido
          if (supplierId) {
            await tx.supplierProductStock.upsert({
              where: {
                productId_supplierId: {
                  productId: product.id,
                  supplierId,
                },
              },
              update: {
                stock: Number.isNaN(stock) ? 0 : stock,
                costPrice: Number.isNaN(costPrice) ? 0 : costPrice,
                ...(supplierSku ? { supplierSku } : {}),
              },
              create: {
                productId: product.id,
                supplierId,
                supplierSku,
                stock: Number.isNaN(stock) ? 0 : stock,
                costPrice: Number.isNaN(costPrice) ? 0 : costPrice,
              },
            });
          }

          if (existing) {
            updatedCount++;
          } else {
            createdCount++;
          }
        });
      } catch (err: unknown) {
        errors.push({
          row: rowNumber,
          internalCode,
          message:
            err instanceof Error
              ? err.message
              : 'Error inesperado al guardar la fila.',
        });
      }
    }

    return {
      totalRows,
      createdCount,
      updatedCount,
      errorCount: errors.length,
      errors,
    };
  }
}
