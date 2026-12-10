import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/database';
import { getLocations, invalidateLocations } from '$lib/server/locations';
import type { User } from '$lib/model/models';

// Set the signed-in user's location
export const PATCH: RequestHandler = async ({ locals, request }) => {
  const user = (await locals.auth())?.user as unknown as User | undefined;
  if (!user) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { locationId?: unknown } | null;
  const locationId = body?.locationId;
  const locations = await getLocations();
  if (typeof locationId !== 'string' || !locations.has(locationId)) {
    return json({ error: 'Invalid location' }, { status: 400 });
  }
  // Permanent spots belong to a location, so moving them is done by an admin
  if (user.hasPermanentParkingSpot && user.locationId && user.locationId !== locationId) {
    return json({ error: 'Users with a permanent parking spot cannot change location' }, { status: 403 });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: { locationId },
    select: { id: true, locationId: true }
  });
  if (user.hasPermanentParkingSpot) invalidateLocations();

  return json(updated, { status: 200 });
}
