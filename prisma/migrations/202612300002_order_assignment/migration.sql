ALTER TABLE "Order" ADD COLUMN "assignedToId" UUID;
CREATE INDEX "Order_assignedToId_idx" ON "Order"("assignedToId");
ALTER TABLE "Order" ADD CONSTRAINT "Order_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
