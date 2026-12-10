import db from '$lib/server/database';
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
  const [locations, spaceCounts, permanentCounts] = await Promise.all([
    db.location.findMany({ orderBy: { name: 'asc' } }),
    db.parkingSpace.groupBy({ by: ['locationId', 'hasCharger'], where: { isActive: true }, _count: { _all: true } }),
    db.user.groupBy({ by: ['locationId'], where: { hasPermanentParkingSpot: true }, _count: { _all: true } }),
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
  }]));
}
