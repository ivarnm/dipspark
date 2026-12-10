import type { User } from "$lib/model/models";
import { getBookingDays } from '$lib/server/bookings';
import { getLocation, getLocations } from '$lib/server/locations';

import type { LayoutServerLoad } from "./$types"
 
export const load: LayoutServerLoad = async ({ locals }) => {
  const session = await locals.auth();
  const user = session?.user as User | undefined;
 
  let bookingDays = null;
  let location = null;
  let locations = null;
  if (user) {
    locations = [...(await getLocations()).values()].map(l => ({ id: l.id, name: l.name }));
    // Users without a location only see the location picker, so skip loading bookings
    if (user.locationId) {
      [bookingDays, location] = await Promise.all([getBookingDays(user), getLocation(user.locationId)]);
    }
  }

  return {
    user: user ?? null,
    bookingDays,
    location,
    locations
  }
}
