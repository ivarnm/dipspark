import {
  BOOKING_TIME_ZONE,
  DATE_OFFSET,
  MAX_BOOKING_DAYS_FORWARD,
  MAX_CANCELLATION_DAYS_FORWARD,
  WEEKDAYS,
  WEEKLY_BOOKING_RELEASE,
  type Weekday,
} from '$lib/constants';

const DAY_MS = 24 * 60 * 60 * 1000;

export type BookingWindow = { startDate: Date, endDate: Date };

// First and last bookable day (inclusive), as UTC midnight like Booking.date is stored
export function getBookingWindow(locationId: string, hasPermanentParkingSpot: boolean, now = new Date()): BookingWindow {
  const release = WEEKLY_BOOKING_RELEASE[locationId];
  return release ? weeklyWindow(release, now) : rollingWindow(hasPermanentParkingSpot, now);
}

export function isInBookingWindow(date: Date, window: BookingWindow): boolean {
  return date >= window.startDate && date <= window.endDate;
}

// Today and the next MAX_BOOKING_DAYS_FORWARD days (more for users with a permanent spot)
function rollingWindow(hasPermanentParkingSpot: boolean, now: Date): BookingWindow {
  const daysForward = hasPermanentParkingSpot ? MAX_CANCELLATION_DAYS_FORWARD : MAX_BOOKING_DAYS_FORWARD;
  const startDate = new Date(now);
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() + DATE_OFFSET);
  const endDate = new Date(startDate.getTime() + daysForward * DAY_MS);
  return { startDate, endDate };
}

// Today until the end of the week (Sunday); from the release time, also all of next week
function weeklyWindow(release: { weekday: Weekday, hour: number }, now: Date): BookingWindow {
  const local = localTime(now);
  const releaseDay = WEEKDAYS.indexOf(release.weekday);
  const daysLeftInWeek = WEEKDAYS.length - 1 - local.weekday;
  const nextWeekOpen = local.weekday > releaseDay || (local.weekday === releaseDay && local.hour >= release.hour);
  const endDate = new Date(local.date.getTime() + (daysLeftInWeek + (nextWeekOpen ? 7 : 0)) * DAY_MS);
  return { startDate: local.date, endDate };
}

const formatter = new Intl.DateTimeFormat('nb-NO', {
  timeZone: BOOKING_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

// Calendar date (as UTC midnight), weekday (0 = Monday) and hour in Norwegian time
function localTime(now: Date) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]));
  const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  return {
    date,
    weekday: (date.getUTCDay() + 6) % 7,
    hour: Number(parts.hour),
  };
}
