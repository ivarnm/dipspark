import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/database';
import { invalidateLocations } from '$lib/server/locations';

type SpaceUpdate = { isActive?: boolean, hasCharger?: boolean, sortOrder?: number };

// Update a parking space (admin only, see hooks.server.ts)
export const PATCH: RequestHandler = async ({ params, request }) => {
  const update = parseUpdate(await request.json().catch(() => null));
  if (!update) {
    return json({ error: 'Invalid update' }, { status: 400 });
  }

  const existing = await db.parkingSpace.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!existing) {
    return json({ error: 'Parking space not found' }, { status: 404 });
  }

  const updated = await db.parkingSpace.update({
    where: { id: params.id },
    data: update,
    select: { id: true, label: true, isActive: true, hasCharger: true, sortOrder: true },
  });
  // Capacity, charger counts and the map come from the location cache. Other server instances pick it up when their cache expires.
  invalidateLocations();
  return json(updated);
};

function parseUpdate(body: unknown): SpaceUpdate | null {
  if (!body || typeof body !== 'object') return null;
  const { isActive, hasCharger, sortOrder } = body as Record<string, unknown>;
  const update: SpaceUpdate = {};
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') return null;
    update.isActive = isActive;
  }
  if (hasCharger !== undefined) {
    if (typeof hasCharger !== 'boolean') return null;
    update.hasCharger = hasCharger;
  }
  if (sortOrder !== undefined) {
    if (typeof sortOrder !== 'number' || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) return null;
    update.sortOrder = sortOrder;
  }
  return Object.keys(update).length > 0 ? update : null;
}
