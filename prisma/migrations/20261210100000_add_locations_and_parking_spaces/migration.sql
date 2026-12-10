-- Backwards compatible: every new column is nullable or has a default, so the
-- current app keeps working. Its new bookings land in Trondheim without a space.

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "locationId" TEXT,
ADD COLUMN     "prefersCharger" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "locationId" TEXT NOT NULL DEFAULT 'trondheim',
ADD COLUMN     "parkingSpaceId" TEXT;

-- CreateTable
CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "assignsSpaces" BOOLEAN NOT NULL DEFAULT false,
    "mapUrl" TEXT,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingSpace" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "hasCharger" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ParkingSpace_pkey" PRIMARY KEY ("id")
);

-- Seed locations (must exist before the foreign keys below are added)
INSERT INTO "Location" ("id", "name", "assignsSpaces", "mapUrl") VALUES
    ('trondheim', 'Trondheim', false, NULL),
    ('bodo', 'Bodø', true, '/maps/bodo.svg');

-- Seed Trondheim spaces. Hidden from users; the active count replaces TOTAL_PARKING_SPOTS (9).
INSERT INTO "ParkingSpace" ("id", "locationId", "label", "sortOrder")
SELECT 'trondheim-T' || lpad(n::text, 2, '0'), 'trondheim', 'T' || lpad(n::text, 2, '0'), n
FROM generate_series(1, 9) AS n;

-- Seed Bodø spaces: every space in the garage (Konrad Klausens vei 4). Labels match the
-- element ids in the SVG map. Only the 44 DIPS spaces (P01–P24 in M10 and 20 in M12) are active.
-- The accessible space (M12-26) is last in sortOrder, so it is assigned only when everything else is taken.
INSERT INTO "ParkingSpace" ("id", "locationId", "label", "hasCharger", "isActive", "sortOrder") VALUES
    ('bodo-M8-1', 'bodo', 'M8-1', false, false, 1),
    ('bodo-M8-2', 'bodo', 'M8-2', false, false, 2),
    ('bodo-M8-3', 'bodo', 'M8-3', false, false, 3),
    ('bodo-M8-4', 'bodo', 'M8-4', false, false, 4),
    ('bodo-M8-5', 'bodo', 'M8-5', false, false, 5),
    ('bodo-P01', 'bodo', 'P01', false, true, 6),
    ('bodo-P02', 'bodo', 'P02', false, true, 7),
    ('bodo-P03', 'bodo', 'P03', false, true, 8),
    ('bodo-P04', 'bodo', 'P04', false, true, 9),
    ('bodo-P05', 'bodo', 'P05', false, true, 10),
    ('bodo-P06', 'bodo', 'P06', false, true, 11),
    ('bodo-P07', 'bodo', 'P07', false, true, 12),
    ('bodo-P08', 'bodo', 'P08', false, true, 13),
    ('bodo-P09', 'bodo', 'P09', false, true, 14),
    ('bodo-P10', 'bodo', 'P10', false, true, 15),
    ('bodo-P12', 'bodo', 'P12', false, true, 16),
    ('bodo-P11', 'bodo', 'P11', false, true, 17),
    ('bodo-P13', 'bodo', 'P13', false, true, 18),
    ('bodo-P14', 'bodo', 'P14', false, true, 19),
    ('bodo-P15', 'bodo', 'P15', false, true, 20),
    ('bodo-P16', 'bodo', 'P16', false, true, 21),
    ('bodo-P17', 'bodo', 'P17', false, true, 22),
    ('bodo-P18', 'bodo', 'P18', false, true, 23),
    ('bodo-P19', 'bodo', 'P19', false, true, 24),
    ('bodo-P20', 'bodo', 'P20', false, true, 25),
    ('bodo-P21', 'bodo', 'P21', true, true, 26),
    ('bodo-P22', 'bodo', 'P22', true, true, 27),
    ('bodo-P23', 'bodo', 'P23', true, true, 28),
    ('bodo-P24', 'bodo', 'P24', true, true, 29),
    ('bodo-P25', 'bodo', 'P25', false, false, 30),
    ('bodo-P26', 'bodo', 'P26', false, false, 31),
    ('bodo-P27', 'bodo', 'P27', false, false, 32),
    ('bodo-P28', 'bodo', 'P28', false, false, 33),
    ('bodo-P29', 'bodo', 'P29', false, false, 34),
    ('bodo-P30', 'bodo', 'P30', false, false, 35),
    ('bodo-M12-01', 'bodo', 'M12-01', false, true, 36),
    ('bodo-M12-02', 'bodo', 'M12-02', false, true, 37),
    ('bodo-M12-03', 'bodo', 'M12-03', false, true, 38),
    ('bodo-M12-04', 'bodo', 'M12-04', false, true, 39),
    ('bodo-M12-05', 'bodo', 'M12-05', true, true, 40),
    ('bodo-M12-06', 'bodo', 'M12-06', true, true, 41),
    ('bodo-M12-07', 'bodo', 'M12-07', true, true, 42),
    ('bodo-M12-08', 'bodo', 'M12-08', true, true, 43),
    ('bodo-M12-09', 'bodo', 'M12-09', false, true, 44),
    ('bodo-M12-10', 'bodo', 'M12-10', false, true, 45),
    ('bodo-M12-11', 'bodo', 'M12-11', false, true, 46),
    ('bodo-M12-12', 'bodo', 'M12-12', false, false, 47),
    ('bodo-M12-13', 'bodo', 'M12-13', false, false, 48),
    ('bodo-M12-14', 'bodo', 'M12-14', false, false, 49),
    ('bodo-M12-15', 'bodo', 'M12-15', false, false, 50),
    ('bodo-M12-16', 'bodo', 'M12-16', false, false, 51),
    ('bodo-M12-17', 'bodo', 'M12-17', false, false, 52),
    ('bodo-M12-18', 'bodo', 'M12-18', false, true, 53),
    ('bodo-M12-19', 'bodo', 'M12-19', false, true, 54),
    ('bodo-M12-20', 'bodo', 'M12-20', false, true, 55),
    ('bodo-M12-21', 'bodo', 'M12-21', false, true, 56),
    ('bodo-M12-22', 'bodo', 'M12-22', false, true, 57),
    ('bodo-M12-23', 'bodo', 'M12-23', false, true, 58),
    ('bodo-M12-24', 'bodo', 'M12-24', false, true, 59),
    ('bodo-M12-25', 'bodo', 'M12-25', false, true, 60),
    ('bodo-M12-27', 'bodo', 'M12-27', false, false, 61),
    ('bodo-M12-28', 'bodo', 'M12-28', false, false, 62),
    ('bodo-M12-29', 'bodo', 'M12-29', false, false, 63),
    ('bodo-M12-30', 'bodo', 'M12-30', false, false, 64),
    ('bodo-M12-31', 'bodo', 'M12-31', false, false, 65),
    ('bodo-M12-32', 'bodo', 'M12-32', false, false, 66),
    ('bodo-M12-33', 'bodo', 'M12-33', false, false, 67),
    ('bodo-M12-34', 'bodo', 'M12-34', false, false, 68),
    ('bodo-M12-35', 'bodo', 'M12-35', false, false, 69),
    ('bodo-M12-36', 'bodo', 'M12-36', false, false, 70),
    ('bodo-M12-37', 'bodo', 'M12-37', false, false, 71),
    ('bodo-M12-38', 'bodo', 'M12-38', false, false, 72),
    ('bodo-M12-39', 'bodo', 'M12-39', false, false, 73),
    ('bodo-M12-40', 'bodo', 'M12-40', false, false, 74),
    ('bodo-TH-01', 'bodo', 'TH-01', false, false, 75),
    ('bodo-TH-02', 'bodo', 'TH-02', false, false, 76),
    ('bodo-TH-03', 'bodo', 'TH-03', false, false, 77),
    ('bodo-TH-04', 'bodo', 'TH-04', false, false, 78),
    ('bodo-TH-05', 'bodo', 'TH-05', false, false, 79),
    ('bodo-TH-06', 'bodo', 'TH-06', false, false, 80),
    ('bodo-TH-07', 'bodo', 'TH-07', false, false, 81),
    ('bodo-TH-08', 'bodo', 'TH-08', false, false, 82),
    ('bodo-TH-09', 'bodo', 'TH-09', false, false, 83),
    ('bodo-TH-10', 'bodo', 'TH-10', false, false, 84),
    ('bodo-TH-11', 'bodo', 'TH-11', false, false, 85),
    ('bodo-TH-12', 'bodo', 'TH-12', false, false, 86),
    ('bodo-TH-13', 'bodo', 'TH-13', false, false, 87),
    ('bodo-TH-14', 'bodo', 'TH-14', false, false, 88),
    ('bodo-TH-15', 'bodo', 'TH-15', false, false, 89),
    ('bodo-TH-16', 'bodo', 'TH-16', false, false, 90),
    ('bodo-TH-17', 'bodo', 'TH-17', false, false, 91),
    ('bodo-TH-18', 'bodo', 'TH-18', false, false, 92),
    ('bodo-TH-19', 'bodo', 'TH-19', false, false, 93),
    ('bodo-TH-20', 'bodo', 'TH-20', false, false, 94),
    ('bodo-B-01', 'bodo', 'B-01', false, false, 95),
    ('bodo-B-02', 'bodo', 'B-02', false, false, 96),
    ('bodo-B-03', 'bodo', 'B-03', false, false, 97),
    ('bodo-B-04', 'bodo', 'B-04', false, false, 98),
    ('bodo-B-05', 'bodo', 'B-05', false, false, 99),
    ('bodo-B-06', 'bodo', 'B-06', false, false, 100),
    ('bodo-B-07', 'bodo', 'B-07', false, false, 101),
    ('bodo-B-08', 'bodo', 'B-08', false, false, 102),
    ('bodo-B-09', 'bodo', 'B-09', true, false, 103),
    ('bodo-B-10', 'bodo', 'B-10', true, false, 104),
    ('bodo-B-11', 'bodo', 'B-11', true, false, 105),
    ('bodo-B-12', 'bodo', 'B-12', false, false, 106),
    ('bodo-B-13', 'bodo', 'B-13', true, false, 107),
    ('bodo-B-14', 'bodo', 'B-14', true, false, 108),
    ('bodo-B-15', 'bodo', 'B-15', true, false, 109),
    ('bodo-B-16', 'bodo', 'B-16', true, false, 110),
    ('bodo-B-17', 'bodo', 'B-17', true, false, 111),
    ('bodo-B-18', 'bodo', 'B-18', true, false, 112),
    ('bodo-B-19', 'bodo', 'B-19', true, false, 113),
    ('bodo-B-20', 'bodo', 'B-20', true, false, 114),
    ('bodo-B-21', 'bodo', 'B-21', true, false, 115),
    ('bodo-B-22', 'bodo', 'B-22', true, false, 116),
    ('bodo-B-23', 'bodo', 'B-23', true, false, 117),
    ('bodo-B-24', 'bodo', 'B-24', true, false, 118),
    ('bodo-M12-26', 'bodo', 'M12-26', false, true, 119);

-- CreateIndex
CREATE UNIQUE INDEX "ParkingSpace_locationId_label_key" ON "ParkingSpace"("locationId", "label");

-- CreateIndex
CREATE INDEX "User_locationId_idx" ON "User"("locationId");

-- CreateIndex
CREATE INDEX "Booking_locationId_date_idx" ON "Booking"("locationId", "date");

-- CreateIndex
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_parkingSpaceId_date_key" ON "Booking"("parkingSpaceId", "date");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_parkingSpaceId_fkey" FOREIGN KEY ("parkingSpaceId") REFERENCES "ParkingSpace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSpace" ADD CONSTRAINT "ParkingSpace_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
