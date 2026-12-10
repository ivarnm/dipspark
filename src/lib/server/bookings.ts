import { randomUUID } from 'node:crypto';
import db from '$lib/server/database';
import { getLocation } from '$lib/server/locations';
import BookingUtils from '$lib/helpers/BookingUtils';
import { DATE_OFFSET, MAX_BOOKING_DAYS_FORWARD, MAX_CANCELLATION_DAYS_FORWARD } from '$lib/constants';
import type { Booking, BookingDay, ParkingLocation, User } from '$lib/model/models';

export type BookingInput = {
  date: Date,
  isCancellationBooking: boolean,
  userId: string,
  wantsCharger?: boolean,
}

export const bookingSelect = {
  id: true,
  date: true,
  isCancellationBooking: true,
  user: {
    select: {
      id: true,
      name: true,
    }
  },
  parkingSpace: {
    select: {
      label: true,
      hasCharger: true,
    }
  }
}

export async function getBookingDays(user: User): Promise<BookingDay[]> {
  const daysForward = user.hasPermanentParkingSpot ? MAX_CANCELLATION_DAYS_FORWARD : MAX_BOOKING_DAYS_FORWARD;
  const startDate = setToMidnight(new Date());
  startDate.setDate(startDate.getDate() + DATE_OFFSET);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + daysForward);

  const location = await getLocation(user.locationId);
  const bookings = await db.booking.findMany({
    where: {
      locationId: location.id,
      date: {
        gte: startDate,
        lte: endDate
      }
    },
    select: bookingSelect
  });

  return BookingUtils.groupBookingsByDate(bookings as Booking[], startDate, endDate);
}

export type BookingCheck = 'ok' | 'forbidden' | 'full';

export async function canBook(request: BookingInput, user: User): Promise<BookingCheck> {
  if (user.id !== request.userId) return 'forbidden';
  // Only users with a permanent spot can cancel it, and they have no reason to book a normal spot
  if (request.isCancellationBooking !== user.hasPermanentParkingSpot) return 'forbidden';

  const location = await getLocation(user.locationId);
  const existingBookings = await db.booking.findMany({
    where: {
      locationId: location.id,
      date: request.date,
    },
    select: bookingSelect
  });

  if (existingBookings.some(b => b.user.id === request.userId)) return 'forbidden';
  const parkingSpotsLeft = BookingUtils.parkingSpotsLeft(existingBookings as Booking[], location);
  if (parkingSpotsLeft <= 0 && !user.hasPermanentParkingSpot) return 'full';
  return 'ok';
}

// Returns null when the location assigns spaces and none are free
export async function createBooking(request: BookingInput, user: User): Promise<Booking | null> {
  const location = await getLocation(user.locationId);
  if (location.assignsSpaces) {
    return await createBookingWithSpace(request, user, location);
  }

  const created = await db.booking.create({
    // Fields are listed explicitly so the client can't set e.g. locationId or parkingSpaceId
    data: {
      date: request.date,
      isCancellationBooking: request.isCancellationBooking,
      userId: request.userId,
      locationId: location.id,
    },
    select: bookingSelect
  });
  return created as Booking;
}

type CreatedBookingRow = {
  id: string,
  date: Date,
  isCancellationBooking: boolean,
  userId: string,
  userName: string,
  label: string,
  hasCharger: boolean,
}

async function createBookingWithSpace(request: BookingInput, user: User, location: ParkingLocation): Promise<Booking | null> {
  const wantsCharger = request.wantsCharger ?? user.prefersCharger;
  // Remember the choice for next time; runs alongside the insert since it doesn't affect it
  const savePreference = wantsCharger !== user.prefersCharger
    ? db.user.update({ where: { id: user.id }, data: { prefersCharger: wantsCharger } })
    : Promise.resolve();

  const [booking] = await Promise.all([assignSpace(request, location.id, wantsCharger), savePreference]);
  return booking;
}

async function assignSpace(request: BookingInput, locationId: string, wantsCharger: boolean): Promise<Booking | null> {
  // Another request can take the chosen space at the same moment (ON CONFLICT), so retry once
  for (let attempt = 0; attempt < 2; attempt++) {
    const row = await insertWithFreeSpace(request, locationId, wantsCharger);
    if (row) {
      return {
        id: row.id,
        date: row.date,
        isCancellationBooking: row.isCancellationBooking,
        user: { id: row.userId, name: row.userName },
        parkingSpace: { label: row.label, hasCharger: row.hasCharger },
      };
    }
  }
  return null;
}

// Picks a free active space (preferring the requested charger option) and inserts the booking in one round trip.
// The date is cast to timestamp(3) so it is compared and stored as UTC, like Prisma does.
async function insertWithFreeSpace(request: BookingInput, locationId: string, wantsCharger: boolean): Promise<CreatedBookingRow | null> {
  const date = request.date.toISOString();
  const rows = await db.$queryRaw<CreatedBookingRow[]>`
    WITH created AS (
      INSERT INTO "Booking" ("id", "date", "userId", "isCancellationBooking", "locationId", "parkingSpaceId")
      SELECT ${randomUUID()}, CAST(${date} AS timestamp(3)), ${request.userId}, false, ${locationId}, ps."id"
      FROM "ParkingSpace" ps
      WHERE ps."locationId" = ${locationId}
        AND ps."isActive"
        AND NOT EXISTS (
          SELECT 1 FROM "Booking" b
          WHERE b."parkingSpaceId" = ps."id" AND b."date" = CAST(${date} AS timestamp(3))
        )
      ORDER BY (ps."hasCharger" = ${wantsCharger}) DESC, ps."sortOrder", ps."label"
      LIMIT 1
      ON CONFLICT DO NOTHING
      RETURNING "id", "date", "isCancellationBooking", "userId", "parkingSpaceId"
    )
    SELECT c."id", c."date", c."isCancellationBooking", c."userId", u."name" AS "userName", ps."label", ps."hasCharger"
    FROM created c
    JOIN "User" u ON u."id" = c."userId"
    JOIN "ParkingSpace" ps ON ps."id" = c."parkingSpaceId"`;
  return rows[0] ?? null;
}

export function setToMidnight(date: Date): Date {
  date.setUTCHours(0, 0, 0, 0);
  return date;
}
