ALTER TABLE "Pallet" ADD COLUMN "dismantledAt" TIMESTAMP(3);
ALTER TABLE "Product" ADD COLUMN "sourcePalletId" UUID;
CREATE INDEX "Product_sourcePalletId_idx" ON "Product"("sourcePalletId");
ALTER TABLE "Product" ADD CONSTRAINT "Product_sourcePalletId_fkey"
  FOREIGN KEY ("sourcePalletId") REFERENCES "Pallet"("productId") ON DELETE RESTRICT ON UPDATE CASCADE;
