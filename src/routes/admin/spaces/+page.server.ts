import { error } from '@sveltejs/kit';
import db from '$lib/server/database';
import { getLocations, DEFAULT_LOCATION_ID } from '$lib/server/locations';
import { setToMidnight } from '$lib/server/bookings';
import type { User } from '$lib/model/models';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = (await locals.auth())!.user as unknown as User;
  const locations = [...(await getLocations()).values()].map(l => ({ id: l.id, name: l.name }));
  const locationId = url.searchParams.get('location') ?? user.locationId ?? DEFAULT_LOCATION_ID;
  if (!locations.some(l => l.id === locationId)) error(404, 'Ukjent lokasjon');

  const today = setToMidnight(new Date());
  const spaces = await db.parkingSpace.findMany({
    where: { locationId },
    select: {
      id: true,
      label: true,
      isActive: true,
      hasCharger: true,
      sortOrder: true,
      _count: { select: { bookings: { where: { date: { gte: today } } } } },
    },
    orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
  });

  return {
    locations,
    locationId,
    spaces: spaces.map(({ _count, ...space }) => ({ ...space, upcomingBookings: _count.bookings })),
  };
};
