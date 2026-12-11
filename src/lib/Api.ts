import { error } from '@sveltejs/kit';
import type { Booking, BookingDay, BookingRequest, ThemeRequest, ThemeStatistic, User } from '$lib/model/models';

type FetchFunction = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export async function GetBookingDays(fetch: FetchFunction): Promise<BookingDay[]> {
  try {
    const res = await fetch("/api/bookings");
    let bookingDays = (await res.json()) as BookingDay[];
    return bookingDays;
  } 
  catch (ex) {
    console.log(ex);
    throw error(500, {
      message: 'Noe gikk galt'
    });
  }
}

// Returns 'full' when there are no parking spaces left that day
export async function BookDay(fetch: FetchFunction, request: BookingRequest): Promise<Booking | 'full' | undefined> {
  try {
    const response = await fetch("/api/bookings", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request)
    });

    if (response.status === 409) {
      return 'full';
    }
    if (!response.ok) {
      console.error('API Error:', response.statusText);
      return;
    }
    return await response.json() as Booking;    
  } 
  catch (ex) {
    console.error('Error:', (ex as Error).message);
  }
}

export async function DeleteBooking(fetch: FetchFunction, bookingId: string) {
  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      console.error('API Error:', response.statusText);
      return;
    }
  } 
  catch (ex) {
    console.error('Error:', (ex as Error)?.message);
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
