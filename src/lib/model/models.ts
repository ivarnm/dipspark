import type { Weekday } from "$lib/constants";

export type User = {
  id: string;
  name: string;
  email: string;
  image: string;
  isAdmin: boolean;
  hasPermanentParkingSpot: boolean;
  locationId: string | null;
  prefersCharger: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type Booking = {
  id: string,
  date: Date,
  isCancellationBooking: boolean,
  user: {
    id: string,
    name: string,
  },
  // Only set where the location assigns specific spaces (Bodø)
  parkingSpace: ParkingSpace | null,
}

export type ParkingSpace = {
  label: string,
  hasCharger: boolean,
}

// Named ParkingLocation to avoid clashing with the DOM Location type
export type ParkingLocation = {
  id: string,
  name: string,
  assignsSpaces: boolean,
  mapUrl: string | null,
  totalSpots: number,
  chargerSpots: number,
  permanentSpots: number,
  // Active spaces; empty where spaces are hidden from users (Trondheim)
  spaces: ParkingSpace[],
  // Set where next week's bookings open at a fixed time (Bodø); null for a rolling window
  weeklyRelease: { weekday: Weekday, hour: number } | null,
}

export type BookingDay = {
  date: string,
  bookings: Booking[],
}

export type BookingRequest = {
  date: Date | string,
  isCancellationBooking: boolean,
  userId: string,
  wantsCharger?: boolean,
}

export type ThemeRequest = {
  userId: string,
  theme: string,
}

export type ThemeStatistic = {
  value: string,
  label: string,
  users: number,
}

export type BookingStatistic = {
  userId: string,
  userName: string,
  bookings: number,
}

export type ParkingSpotStatistic = {
  date: string,
  spotsUsed: number,
}