import { error } from '@sveltejs/kit';
import type { Booking, BookingDay, BookingRequest, ThemeRequest, ThemeStatistic, User } from '$lib/model/models';

type FetchFunction = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export async function GetBookingDays(fetch: FetchFunction): Promise<BookingDay[]> {
  try {
    const res = await fetch("/api/bookings");
    if (!res.ok) throw new Error(`GET /api/bookings failed: ${res.status}`);
    const bookingDays = (await res.json()) as BookingDay[];
    return bookingDays;
  } 
  catch (ex) {
    console.log(ex);
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

export type BookingFailure = 'full' | 'forbidden' | 'signedOut' | 'error';
export type BookDayResult = { booking: Booking, failure?: undefined } | { booking?: undefined, failure: BookingFailure };

function failureFromStatus(status: number): BookingFailure {
  if (status === 409) return 'full';
  if (status === 401) return 'signedOut';
  if (status === 403) return 'forbidden';
  return 'error';
}

export async function BookDay(fetch: FetchFunction, request: BookingRequest): Promise<BookDayResult> {
  try {
    const response = await fetch("/api/bookings", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request)
    });
    if (!response.ok) {
      console.error('API Error:', response.status, response.statusText);
      return { failure: failureFromStatus(response.status) };
    }
    return { booking: await response.json() as Booking };
  }
  catch (ex) {
    console.error('Error:', (ex as Error).message);
    return { failure: 'error' };
  }
}

// Returns null when the booking is gone (also if it was already deleted)
export async function DeleteBooking(fetch: FetchFunction, bookingId: string): Promise<BookingFailure | null> {
  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    });
    if (!response.ok && response.status !== 404) {
      console.error('API Error:', response.status, response.statusText);
      return failureFromStatus(response.status);
    }
    return null;
  }
  catch (ex) {
    console.error('Error:', (ex as Error)?.message);
    return 'error';
  }
}

export function bookingFailureMessage(failure: BookingFailure, action: 'book' | 'delete'): string {
  switch (failure) {
    case 'full':
      return 'Det ble fullt før bookingen din gikk gjennom.';
    case 'signedOut':
      return 'Du er logget ut. Last inn siden på nytt og logg inn.';
    case 'forbidden':
      return action === 'book'
        ? 'Kunne ikke booke denne dagen.'
        : 'Du kan ikke fjerne denne bookingen.';
    default:
      return action === 'book'
        ? 'Noe gikk galt, og bookingen ble ikke lagret. Prøv igjen.'
        : 'Noe gikk galt, og reservasjonen ble ikke fjernet. Prøv igjen.';
  }
}

export async function GetUsers(fetch: FetchFunction, locationId: string): Promise<User[]> {
  try {
    const res = await fetch(`/api/admin/statistics/users?locationId=${encodeURIComponent(locationId)}`);
    const users = (await res.json()) as User[];
    return users;
  } 
  catch (ex) {
    console.log(ex)
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

export async function SetTheme(fetch: FetchFunction, request: ThemeRequest) {
  try {
    const response = await fetch("/api/themes", {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      console.error('API Error:', response.statusText);
      return;
    }
    return await response.json() as ThemeRequest;  
  }
  catch (ex) {
    console.log(ex)
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

export async function SetLocation(fetch: FetchFunction, locationId: string): Promise<boolean> {
  try {
    const response = await fetch("/api/users/me/location", {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ locationId })
    });
    if (!response.ok) {
      console.error('API Error:', response.statusText);
    }
    return response.ok;
  }
  catch (ex) {
    console.error('Error:', (ex as Error)?.message);
    return false;
  }
}

export async function GetThemeStatistics(fetch: FetchFunction): Promise<ThemeStatistic[]> {
  try {
    const res = await fetch("/api/admin/statistics/themes");
    const result = (await res.json()) as ThemeStatistic[];
    return result;
  }
  catch (ex) {
    console.log(ex)
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

export async function GetAllBookings(fetch: FetchFunction, locationId: string): Promise<Booking[]> {
  try {
    const res = await fetch(`/api/admin/statistics/bookings?locationId=${encodeURIComponent(locationId)}`);
    const result = (await res.json()) as Booking[];
    result.forEach(booking => booking.date = new Date(booking.date));
    return result;
  }
  catch (ex) {
    console.log(ex)
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

export type ParkingSpaceUpdate = { isActive?: boolean, hasCharger?: boolean, sortOrder?: number };

export async function UpdateParkingSpace(fetch: FetchFunction, id: string, update: ParkingSpaceUpdate): Promise<boolean> {
  try {
    const response = await fetch(`/api/admin/parking-spaces/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(update)
    });
    if (!response.ok) {
      console.error('API Error:', response.statusText);
    }
    return response.ok;
  }
  catch (ex) {
    console.error('Error:', (ex as Error)?.message);
    return false;
  }
}
