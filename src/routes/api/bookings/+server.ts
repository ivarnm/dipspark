import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { BookingRequest, User } from '$lib/model/models';
import { canBook, createBooking, getBookingDays, isDuplicateBooking, setToMidnight, type BookingInput } from '$lib/server/bookings';

export const GET: RequestHandler = async ({ locals }) => {
  const user = (await locals.auth())!.user as unknown as User;
  return json(await getBookingDays(user));
}

export const POST: RequestHandler = async ({ locals, request }) => {
  const bookingRequest = await parseBookingRequest(request);
  if (!bookingRequest) {
    return json({ error: 'Invalid booking request' }, { status: 400 });
  }
  const user = (await locals.auth())?.user as unknown as User | undefined;
  const check = user ? await canBook(bookingRequest, user) : 'forbidden';
  if (check === 'full') {
    return json({ error: 'No parking spaces left' }, { status: 409 });
  }
  if (!user || check !== 'ok') {
    return json({ error: 'User is not allowed to book the parking spot' }, { status: 403 });
  }

  let created;
  try {
    created = await createBooking(bookingRequest, user);
  } catch (error) {
    if (isDuplicateBooking(error)) {
      return json({ error: 'User is not allowed to book the parking spot' }, { status: 403 });
    }
    throw error;
  }
  if (!created) {
    return json({ error: 'No parking spaces left' }, { status: 409 });
  }
  return json(created, { status: 201 });
}

async function parseBookingRequest(request: Request): Promise<BookingInput | null> {
  const bookingRequest = await request.json() as BookingRequest;
  if (!bookingRequest.date || 
    !bookingRequest.userId || 
    bookingRequest.isCancellationBooking === undefined || 
    bookingRequest.isCancellationBooking === null
  ) {
    return null;
  }
  return {
    date: setToMidnight(new Date(bookingRequest.date)),
    isCancellationBooking: bookingRequest.isCancellationBooking,
    userId: bookingRequest.userId,
    wantsCharger: typeof bookingRequest.wantsCharger === 'boolean' ? bookingRequest.wantsCharger : undefined,
  };
}
