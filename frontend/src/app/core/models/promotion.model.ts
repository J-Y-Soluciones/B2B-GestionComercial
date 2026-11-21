export interface QuantityTierRow {
  id?: string;
  minQuantity: number;
  maxQuantity: number | null;
  tierPrice: number;
  isActive: boolean;
}

export interface ProductPromoItem {
  id: string;
  internalCode: string;
  name: string;
  category: string;
  brand: string;
  priceTiers: { tier: number; price: number | string }[];
  quantityTiers: QuantityTierRow[];
}

export interface PromotionsOverviewResponse {
  pilotActive: boolean;
  stats: {
    totalProducts: number;
    configuredProducts: number;
    totalRules: number;
    activeRules: number;
  };
  products: ProductPromoItem[];
}

export interface UpsertTiersPayload {
  productId: string;
  tiers: {
    minQuantity: number;
    maxQuantity: number | null;
    tierPrice: number;
    isActive: boolean;
  }[];
}
