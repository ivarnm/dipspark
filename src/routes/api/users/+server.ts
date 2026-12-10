import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/database';
import { getLocation } from '$lib/server/locations';
import type { User } from '$lib/model/models';

export const GET: RequestHandler = async ({ locals }) => {
  const user = (await locals.auth())!.user as unknown as User;
  const location = await getLocation(user.locationId);
  const users = await db.user.findMany({
    where: { locationId: location.id },
    select: { id: true, name: true, image: true, hasPermanentParkingSpot: true, locationId: true },
  });
  return json(users)
}
