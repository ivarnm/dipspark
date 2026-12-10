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
  }
}

// Named ParkingLocation to avoid clashing with the DOM Location type
export type ParkingLocation = {
  id: string,
  name: string,
  assignsSpaces: boolean,
  mapUrl: string | null,
  totalSpots: number,
  permanentSpots: number,
}

export type BookingDay = {
  date: string,
  bookings: Booking[],
}

export type BookingRequest = {
  date: Date | string,
  isCancellationBooking: boolean,
  userId: string,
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