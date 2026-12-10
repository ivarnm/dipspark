export const MAX_BOOKING_DAYS_FORWARD = 5;
export const MAX_CANCELLATION_DAYS_FORWARD = 9;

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
	{ value: 'christmas', label: 'Jul' }
	// { value: 'winter', label: 'Vinter' }
];
