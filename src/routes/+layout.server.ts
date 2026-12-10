import type { User } from "$lib/model/models";
import { getBookingDays } from '$lib/server/bookings';
import { getLocation } from '$lib/server/locations';

import type { LayoutServerLoad } from "./$types"
 
export const load: LayoutServerLoad = async ({ locals }) => {
  const session = await locals.auth();
  const user = session?.user as User | undefined;
 
  let bookingDays = null;
  let location = null;
  if (user) {
    [bookingDays, location] = await Promise.all([getBookingDays(user), getLocation(user.locationId)]);
  }

  return {
    user: user ?? null,
    bookingDays,
    location
  }
}
