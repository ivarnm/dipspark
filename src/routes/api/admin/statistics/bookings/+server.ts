import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/database';
import { getLocation } from '$lib/server/locations';
import { bookingSelect } from '$lib/server/bookings';
import type { User } from '$lib/model/models';

export const GET: RequestHandler = async ({ locals }) => {
  const user = (await locals.auth())!.user as unknown as User;
  const location = await getLocation(user.locationId);
	const bookings = await db.booking.findMany({
    where: { locationId: location.id },
		select: bookingSelect,
    orderBy: {
      date: 'asc',
    }
	});

  return json(bookings);
};
