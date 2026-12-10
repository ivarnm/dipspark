export const MAX_BOOKING_DAYS_FORWARD = 5;
export const MAX_CANCELLATION_DAYS_FORWARD = 9;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

// Locations where bookings open one week at a time instead of MAX_BOOKING_DAYS_FORWARD:
// the current week (Monday–Sunday) is open, and next week opens at the given weekday and hour, Norwegian time
export const WEEKLY_BOOKING_RELEASE: Record<string, { weekday: Weekday; hour: number }> = {
	bodo: { weekday: 'Sun', hour: 16 }
};
export const BOOKING_TIME_ZONE = 'Europe/Oslo';

// Charger spaces are hidden until we know whether any exist. Data model and ParkingSpace.hasCharger are kept;
// set to true to bring back the charger choice, charger counts/icons and charger-aware space assignment.
export const CHARGERS_ENABLED = false;

export const DATE_FORMAT = 'yyyy-MM-dd';
export const DATE_OFFSET = 0;

export const INFO_PAGES = [
	{ locationId: 'trondheim', label: 'Trondheim', href: '/info/trondheim' },
	{ locationId: 'bodo', label: 'Bodø', href: '/info/bodo' }
];

export const infoPageFor = (locationId: string | null | undefined) =>
	INFO_PAGES.find((page) => page.locationId === locationId)?.href ?? INFO_PAGES[0].href;

export const THEMES = [
	{ value: 'system', label: 'Automatisk' },
	{ value: 'light', label: 'Lys' },
	{ value: 'dark', label: 'Mørk' },
	{ value: 'warm', label: 'Varm' },
	{ value: 'cool', label: 'Kald' },
	// { value: 'halloween', label: 'Halloween' },
	{ value: 'christmas', label: 'Jul' },
	{ value: 'starwars', label: 'Star Wars' }
	// { value: 'winter', label: 'Vinter' }
];
