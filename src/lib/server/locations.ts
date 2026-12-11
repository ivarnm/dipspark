import db from '$lib/server/database';
import { WEEKLY_BOOKING_RELEASE } from '$lib/constants';
import type { ParkingLocation } from '$lib/model/models';

export const DEFAULT_LOCATION_ID = 'trondheim';

// Each server instance has its own cache, and spaces are edited directly in the database,
// so entries expire instead of being invalidated
const CACHE_TTL_MS = 5 * 60 * 1000;

let cache: { expiresAt: number; locations: Promise<Map<string, ParkingLocation>> } | null = null;

export function getLocations(): Promise<Map<string, ParkingLocation>> {
  if (!cache || cache.expiresAt < Date.now()) {
    const locations = loadLocations();
    cache = { expiresAt: Date.now() + CACHE_TTL_MS, locations };
    locations.catch(() => { cache = null; });
  }
  return cache.locations;
}

export async function getLocation(locationId: string | null | undefined): Promise<ParkingLocation> {
  const locations = await getLocations();
  const location = locations.get(locationId ?? DEFAULT_LOCATION_ID) ?? locations.get(DEFAULT_LOCATION_ID);
  if (!location) throw new Error(`Location ${locationId} not found`);
  return location;
}

export function invalidateLocations() {
  cache = null;
}

async function loadLocations(): Promise<Map<string, ParkingLocation>> {
  const [locations, spaceCounts, permanentCounts, visibleSpaces] = await Promise.all([
    db.location.findMany({ orderBy: { name: 'asc' } }),
    db.parkingSpace.groupBy({ by: ['locationId', 'hasCharger'], where: { isActive: true }, _count: { _all: true } }),
    db.user.groupBy({ by: ['locationId'], where: { hasPermanentParkingSpot: true }, _count: { _all: true } }),
    // Only locations that assign spaces show them to users (map), so only those are sent to the client
    db.parkingSpace.findMany({
      where: { isActive: true, location: { assignsSpaces: true } },
      select: { locationId: true, label: true, hasCharger: true },
      orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
    }),
  ]);

  const spots = (locationId: string, onlyChargers: boolean) => spaceCounts
    .filter(c => c.locationId === locationId && (!onlyChargers || c.hasCharger))
    .reduce((sum, c) => sum + c._count._all, 0);
  const permanentSpots = (locationId: string) => permanentCounts
    .filter(c => (c.locationId ?? DEFAULT_LOCATION_ID) === locationId)
    .reduce((sum, c) => sum + c._count._all, 0);

  return new Map(locations.map(location => [location.id, {
    id: location.id,
    name: location.name,
    assignsSpaces: location.assignsSpaces,
    mapUrl: location.mapUrl,
    totalSpots: spots(location.id, false),
    chargerSpots: spots(location.id, true),
    permanentSpots: permanentSpots(location.id),
    spaces: visibleSpaces
      .filter(s => s.locationId === location.id)
      .map(s => ({ label: s.label, hasCharger: s.hasCharger })),
    weeklyRelease: WEEKLY_BOOKING_RELEASE[location.id] ?? null,
  }]));
}

// Location from a ?locationId= query parameter, falling back to the user's own; null for an unknown id
export async function locationFromQuery(url: URL, fallbackLocationId: string | null | undefined): Promise<ParkingLocation | null> {
  const requested = url.searchParams.get('locationId');
  if (!requested) return getLocation(fallbackLocationId);
  return (await getLocations()).get(requested) ?? null;
}
