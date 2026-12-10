import type { Booking, BookingDay, ParkingLocation } from "$lib/model/models";

type Capacity = Pick<ParkingLocation, 'totalSpots' | 'permanentSpots'>;

function parkingSpotsLeft(bookings: Booking[], location: Capacity) : number {
  const cancellationBookings = bookings.filter(b => b.isCancellationBooking).length;
  const normalBookings = bookings.filter(b => !b.isCancellationBooking).length;
  return location.totalSpots - location.permanentSpots + cancellationBookings - normalBookings;
}

function chargersLeft(bookings: Booking[], location: Pick<ParkingLocation, 'chargerSpots'>): number {
  return location.chargerSpots - bookings.filter(b => b.parkingSpace?.hasCharger).length;
}

function groupBookingsByDate(bookings: Booking[], startDate: Date, endDate: Date): BookingDay[] {
  const bookingDays: { [key: string]: BookingDay } = {};
  for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
    const dateString = formatDate(date);
    bookingDays[dateString] = {
      date: dateString,
      bookings: [],
    };
  }

  bookings.forEach(booking => {
    const dateString = formatDate(booking.date);
    bookingDays[dateString]?.bookings.push(booking);
  });

  return Object.values(bookingDays);
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export default {
  parkingSpotsLeft,
  chargersLeft,
  groupBookingsByDate,
  formatDate
}
