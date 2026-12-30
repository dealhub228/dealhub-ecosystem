CREATE TYPE "ManifestStatus" AS ENUM ('UNKNOWN', 'PARTIAL', 'VERIFIED');
ALTER TABLE "Pallet" ADD COLUMN "manifestStatus" "ManifestStatus" NOT NULL DEFAULT 'UNKNOWN';
UPDATE "Pallet" SET "manifestStatus" = CASE WHEN "manifestKnown" = TRUE THEN 'VERIFIED'::"ManifestStatus" ELSE 'UNKNOWN'::"ManifestStatus" END;
ALTER TABLE "Pallet" DROP COLUMN "manifestKnown";
