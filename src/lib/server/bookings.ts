import db from '$lib/server/database';
import { getLocation } from '$lib/server/locations';
import BookingUtils from '$lib/helpers/BookingUtils';
import { DATE_OFFSET, MAX_BOOKING_DAYS_FORWARD, MAX_CANCELLATION_DAYS_FORWARD } from '$lib/constants';
import type { Booking, BookingDay, User } from '$lib/model/models';

export type BookingInput = {
  date: Date,
  isCancellationBooking: boolean,
  userId: string,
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

export async function canBook(request: BookingInput, user: User): Promise<boolean> {
  if (user.id !== request.userId) return false;
  // Only users with a permanent spot can cancel it, and they have no reason to book a normal spot
  if (request.isCancellationBooking !== user.hasPermanentParkingSpot) return false;

  const location = await getLocation(user.locationId);
  const existingBookings = await db.booking.findMany({
    where: {
      locationId: location.id,
      date: request.date,
    },
    select: bookingSelect
  });

  if (existingBookings.some(b => b.user.id === request.userId)) return false;
  const parkingSpotsLeft = BookingUtils.parkingSpotsLeft(existingBookings as Booking[], location);
  if (parkingSpotsLeft <= 0 && !user.hasPermanentParkingSpot) return false;
  return true;
}

export async function createBooking(request: BookingInput, user: User): Promise<Booking> {
  const location = await getLocation(user.locationId);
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

export function setToMidnight(date: Date): Date {
  date.setUTCHours(0, 0, 0, 0);
  return date;
}
