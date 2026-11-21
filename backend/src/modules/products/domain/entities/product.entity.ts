// backend/src/modules/products/domain/entities/product.entity.ts
import type { PriceTierEntity } from './price-tier.entity.js';
import type { SupplierStockEntity } from './supplier-stock.entity.js';

export interface ProductQuantityTierView {
  id: string;
  minQuantity: number;
  maxQuantity: number | null;
  tierPrice: number;
  isActive: boolean;
}

export class ProductEntity {
  id: string;
  internalCode: string;
  barcode?: string | null;
  name: string;
  category: string;
  brand: string;
  imageUrl?: string | null;
  minStock: number;
  isActive: boolean;
  isTaxable: boolean;
  totalStock: number;
  priceTiers: PriceTierEntity[];
  quantityTiers: ProductQuantityTierView[];
  stocks: SupplierStockEntity[];
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<ProductEntity>) {
    Object.assign(this, partial);
  }
}
