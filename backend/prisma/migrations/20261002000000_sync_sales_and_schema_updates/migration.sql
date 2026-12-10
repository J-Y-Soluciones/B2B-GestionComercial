-- CreateEnum (Idempotente)
DO $$ BEGIN
    CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD_POS', 'BANK_TRANSFER', 'YAPE_PLIN');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "InvoiceType" AS ENUM ('BOLETA', 'FACTURA', 'NOTA_VENTA');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "InvoiceStatus" AS ENUM ('PENDING_TRANSMISSION', 'ACCEPTED', 'REJECTED', 'ANULLED');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ReturnCondition" AS ENUM ('GOOD_CONDITION', 'DEFECTIVE');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "CreditVoucherStatus" AS ENUM ('ACTIVE', 'REDEEMED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AlterTable Product
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "barcode" VARCHAR(50);
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isTaxable" BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS "Product_barcode_key" ON "Product"("barcode");
CREATE INDEX IF NOT EXISTS "Product_barcode_idx" ON "Product"("barcode");
CREATE INDEX IF NOT EXISTS "Product_isTaxable_idx" ON "Product"("isTaxable");

-- AlterTable SupplierProductStock
ALTER TABLE "SupplierProductStock" ADD COLUMN IF NOT EXISTS "guaranteeStock" INTEGER NOT NULL DEFAULT 0;

-- AlterTable ProformaDetail
ALTER TABLE "ProformaDetail" ADD COLUMN IF NOT EXISTS "supplierId" UUID;

-- CreateTable ProductQuantityTier
CREATE TABLE IF NOT EXISTS "ProductQuantityTier" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "productId" UUID NOT NULL,
    "minQuantity" INTEGER NOT NULL,
    "maxQuantity" INTEGER,
    "tierPrice" DECIMAL(12,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductQuantityTier_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProductQuantityTier_productId_idx" ON "ProductQuantityTier"("productId");

-- CreateTable Sale
CREATE TABLE IF NOT EXISTS "Sale" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(30) NOT NULL,
    "proformaId" UUID,
    "customerId" UUID NOT NULL,
    "sellerId" UUID NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "igvAmount" DECIMAL(12,2) NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateTable SaleDetail
CREATE TABLE IF NOT EXISTS "SaleDetail" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "saleId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "supplierId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "priceTier" INTEGER NOT NULL,
    "costPrice" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "SaleDetail_pkey" PRIMARY KEY ("id")
);

-- CreateTable Payment
CREATE TABLE IF NOT EXISTS "Payment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "saleId" UUID NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "receivedAmount" DECIMAL(12,2),
    "changeAmount" DECIMAL(12,2),
    "operationCode" VARCHAR(50),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable Invoice
CREATE TABLE IF NOT EXISTS "Invoice" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "saleId" UUID NOT NULL,
    "type" "InvoiceType" NOT NULL,
    "series" VARCHAR(10) NOT NULL,
    "correlative" INTEGER NOT NULL,
    "fullCode" VARCHAR(30) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'PENDING_TRANSMISSION',
    "externalId" VARCHAR(100),
    "qrCodeUrl" TEXT,
    "cdrHash" VARCHAR(100),
    "errorMessage" TEXT,
    "issuedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable WorkshopProspect
CREATE TABLE IF NOT EXISTS "WorkshopProspect" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "workshopName" VARCHAR(180),
    "location" TEXT NOT NULL,
    "notes" TEXT,
    "convertedCustomerId" UUID,
    "convertedAt" TIMESTAMPTZ(6),
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "WorkshopProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable SaleReturn
CREATE TABLE IF NOT EXISTS "SaleReturn" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(30) NOT NULL,
    "saleId" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "processedById" UUID NOT NULL,
    "condition" "ReturnCondition" NOT NULL,
    "reason" TEXT NOT NULL,
    "totalRefund" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SaleReturn_pkey" PRIMARY KEY ("id")
);

-- CreateTable SaleReturnItem
CREATE TABLE IF NOT EXISTS "SaleReturnItem" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "saleReturnId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "supplierId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "condition" "ReturnCondition" NOT NULL,

    CONSTRAINT "SaleReturnItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable CreditVoucher
CREATE TABLE IF NOT EXISTS "CreditVoucher" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(30) NOT NULL,
    "saleReturnId" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "CreditVoucherStatus" NOT NULL DEFAULT 'ACTIVE',
    "redeemedSaleId" UUID,
    "redeemedAt" TIMESTAMPTZ(6),
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditVoucher_pkey" PRIMARY KEY ("id")
);

-- CreateIndexes
CREATE UNIQUE INDEX IF NOT EXISTS "Sale_code_key" ON "Sale"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "Sale_proformaId_key" ON "Sale"("proformaId");
CREATE INDEX IF NOT EXISTS "Sale_code_idx" ON "Sale"("code");
CREATE INDEX IF NOT EXISTS "Sale_customerId_idx" ON "Sale"("customerId");
CREATE INDEX IF NOT EXISTS "Sale_sellerId_idx" ON "Sale"("sellerId");

CREATE INDEX IF NOT EXISTS "SaleDetail_saleId_idx" ON "SaleDetail"("saleId");
CREATE INDEX IF NOT EXISTS "SaleDetail_productId_idx" ON "SaleDetail"("productId");
CREATE INDEX IF NOT EXISTS "SaleDetail_supplierId_idx" ON "SaleDetail"("supplierId");

CREATE INDEX IF NOT EXISTS "Payment_saleId_idx" ON "Payment"("saleId");

CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_saleId_key" ON "Invoice"("saleId");
CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_fullCode_key" ON "Invoice"("fullCode");
CREATE INDEX IF NOT EXISTS "Invoice_fullCode_idx" ON "Invoice"("fullCode");
CREATE INDEX IF NOT EXISTS "Invoice_status_idx" ON "Invoice"("status");

CREATE INDEX IF NOT EXISTS "WorkshopProspect_phone_idx" ON "WorkshopProspect"("phone");
CREATE INDEX IF NOT EXISTS "WorkshopProspect_createdById_idx" ON "WorkshopProspect"("createdById");

CREATE INDEX IF NOT EXISTS "SaleReturn_saleId_idx" ON "SaleReturn"("saleId");
CREATE INDEX IF NOT EXISTS "SaleReturn_customerId_idx" ON "SaleReturn"("customerId");

CREATE INDEX IF NOT EXISTS "SaleReturnItem_saleReturnId_idx" ON "SaleReturnItem"("saleReturnId");
CREATE INDEX IF NOT EXISTS "SaleReturnItem_productId_idx" ON "SaleReturnItem"("productId");

CREATE UNIQUE INDEX IF NOT EXISTS "CreditVoucher_code_key" ON "CreditVoucher"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "CreditVoucher_saleReturnId_key" ON "CreditVoucher"("saleReturnId");
CREATE INDEX IF NOT EXISTS "CreditVoucher_code_idx" ON "CreditVoucher"("code");
CREATE INDEX IF NOT EXISTS "CreditVoucher_customerId_idx" ON "CreditVoucher"("customerId");
CREATE INDEX IF NOT EXISTS "CreditVoucher_status_idx" ON "CreditVoucher"("status");

-- AddForeignKeys (Idempotentes)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductQuantityTier_productId_fkey') THEN
        ALTER TABLE "ProductQuantityTier" ADD CONSTRAINT "ProductQuantityTier_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Sale_customerId_fkey') THEN
        ALTER TABLE "Sale" ADD CONSTRAINT "Sale_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Sale_sellerId_fkey') THEN
        ALTER TABLE "Sale" ADD CONSTRAINT "Sale_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Sale_proformaId_fkey') THEN
        ALTER TABLE "Sale" ADD CONSTRAINT "Sale_proformaId_fkey" FOREIGN KEY ("proformaId") REFERENCES "Proforma"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleDetail_saleId_fkey') THEN
        ALTER TABLE "SaleDetail" ADD CONSTRAINT "SaleDetail_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleDetail_productId_fkey') THEN
        ALTER TABLE "SaleDetail" ADD CONSTRAINT "SaleDetail_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleDetail_supplierId_fkey') THEN
        ALTER TABLE "SaleDetail" ADD CONSTRAINT "SaleDetail_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Payment_saleId_fkey') THEN
        ALTER TABLE "Payment" ADD CONSTRAINT "Payment_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Invoice_saleId_fkey') THEN
        ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WorkshopProspect_createdById_fkey') THEN
        ALTER TABLE "WorkshopProspect" ADD CONSTRAINT "WorkshopProspect_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturn_saleId_fkey') THEN
        ALTER TABLE "SaleReturn" ADD CONSTRAINT "SaleReturn_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturn_customerId_fkey') THEN
        ALTER TABLE "SaleReturn" ADD CONSTRAINT "SaleReturn_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturn_processedById_fkey') THEN
        ALTER TABLE "SaleReturn" ADD CONSTRAINT "SaleReturn_processedById_fkey" FOREIGN KEY ("processedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturnItem_saleReturnId_fkey') THEN
        ALTER TABLE "SaleReturnItem" ADD CONSTRAINT "SaleReturnItem_saleReturnId_fkey" FOREIGN KEY ("saleReturnId") REFERENCES "SaleReturn"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturnItem_productId_fkey') THEN
        ALTER TABLE "SaleReturnItem" ADD CONSTRAINT "SaleReturnItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleReturnItem_supplierId_fkey') THEN
        ALTER TABLE "SaleReturnItem" ADD CONSTRAINT "SaleReturnItem_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CreditVoucher_saleReturnId_fkey') THEN
        ALTER TABLE "CreditVoucher" ADD CONSTRAINT "CreditVoucher_saleReturnId_fkey" FOREIGN KEY ("saleReturnId") REFERENCES "SaleReturn"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CreditVoucher_customerId_fkey') THEN
        ALTER TABLE "CreditVoucher" ADD CONSTRAINT "CreditVoucher_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;