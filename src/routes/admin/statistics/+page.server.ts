import { getLocations } from '$lib/server/locations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  // Capacity per location for the utilization numbers; the space list isn't needed here
  const locations = [...(await getLocations()).values()].map(location => ({ ...location, spaces: [] }));
  return { locations };
};
