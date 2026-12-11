import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/database';
import { locationFromQuery } from '$lib/server/locations';
import type { User } from '$lib/model/models';

export const GET: RequestHandler = async ({ locals, url }) => {
  const user = (await locals.auth())!.user as unknown as User;
  const location = await locationFromQuery(url, user.locationId);
  if (!location) {
    return json({ error: 'Unknown location' }, { status: 400 });
  }
  const users = await db.user.findMany({
    where: { locationId: location.id },
    select: { id: true, name: true, hasPermanentParkingSpot: true, locationId: true },
  });
  return json(users)
}
