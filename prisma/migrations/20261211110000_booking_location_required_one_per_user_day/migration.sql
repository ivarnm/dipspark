-- Deploy only when the app sets Booking.locationId on every booking (#9).
-- Fails if a user already has two bookings on the same day; check first with:
--   SELECT "userId", "date", count(*) FROM "Booking" GROUP BY 1, 2 HAVING count(*) > 1;

-- AlterTable
ALTER TABLE "Booking" ALTER COLUMN "locationId" DROP DEFAULT;

-- One booking per user per day; also covers lookups by userId, so the separate index is no longer needed
-- CreateIndex
CREATE UNIQUE INDEX "Booking_userId_date_key" ON "Booking"("userId", "date");

-- DropIndex
DROP INDEX "Booking_userId_idx";
