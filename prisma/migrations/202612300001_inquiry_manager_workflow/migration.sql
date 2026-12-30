-- Add enquiry contact and manager workflow metadata
-- Customer password hash is required by the existing customer authentication API.
ALTER TABLE "Customer" ADD COLUMN "passwordHash" TEXT;
CREATE TYPE "ContactMethod" AS ENUM ('EMAIL', 'PHONE');
ALTER TABLE "Order" ADD COLUMN "contactMethod" "ContactMethod" NOT NULL DEFAULT 'EMAIL', ADD COLUMN "city" TEXT, ADD COLUMN "postalCode" TEXT, ADD COLUMN "responseDueAt" TIMESTAMP(3);
CREATE TABLE "OrderHistory" ("id" UUID NOT NULL, "orderId" UUID NOT NULL, "status" "OrderStatus" NOT NULL, "note" TEXT, "actorId" UUID, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "OrderHistory_pkey" PRIMARY KEY ("id"));
CREATE INDEX "OrderHistory_orderId_createdAt_idx" ON "OrderHistory"("orderId", "createdAt");
ALTER TABLE "OrderHistory" ADD CONSTRAINT "OrderHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
