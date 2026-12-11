<script lang="ts">
  import { bookingDays, location, user, wantsCharger } from '$lib/stores/stores'
  import styles from '$lib/Styles'
  import BookingUtils from "$lib/helpers/BookingUtils"
  import { BookDay, GetBookingDays, bookingFailureMessage } from '$lib/Api'
	import BookedDate from '$lib/components/BookedDate.svelte';
	import Button from '$lib/components/Button.svelte';
	import type { BookingDay } from '$lib/model/models';
	import { CHARGERS_ENABLED, type Weekday } from '$lib/constants';

  const WEEKDAY_NAMES: Record<Weekday, string> = {
    Mon: 'mandag', Tue: 'tirsdag', Wed: 'onsdag', Thu: 'torsdag', Fri: 'fredag', Sat: 'lørdag', Sun: 'søndag',
  };

  const haveBookedDay = (bookingDay: BookingDay) => {
    return bookingDay.bookings.find(booking => booking.user.id == $user.id);
  }

  const isWeekday = (date: string) => {
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    return day >= 1 && day <= 5;
  }

  let isBookingAll = false;
  let bookAllResult = '';
  let bookAllFailed = false;

  $: dateStyles = $bookingDays.map((day, i) => {
    const fullyBooked = !spotsLeft[i] && !haveBookedDay(day);
    if (haveBookedDay(day)) {
      return styles.button.secondary;
    }
    return {
      ...styles.button.neutral,
      expandedBackgroundColor: "--primary-70",
      expandedHoverColor: "--primary-80",
      expandedColor: fullyBooked ? "--neutral-30" : "--neutral-0",
      color: fullyBooked ? "--neutral-60" : "--neutral-100"
    }
  })

  $: spotsLeft = $bookingDays.map(day => BookingUtils.parkingSpotsLeft(day.bookings, $location));

  $: weeklyRelease = $location.weeklyRelease;
  $: canBookAll = !!weeklyRelease && !$user.hasPermanentParkingSpot;
  $: bookableWeekdays = $bookingDays.filter((day, i) => isWeekday(day.date) && !haveBookedDay(day) && spotsLeft[i] > 0);

  const bookAllWeekdays = async () => {
    if (isBookingAll || bookableWeekdays.length === 0) return;
    isBookingAll = true;
    bookAllResult = '';
    bookAllFailed = false;
    try {
      const results = await Promise.all(bookableWeekdays.map(day => BookDay(fetch, {
        userId: $user.id,
        date: day.date,
        isCancellationBooking: false,
        ...(CHARGERS_ENABLED && $location.assignsSpaces ? { wantsCharger: $wantsCharger } : {}),
      })));

      const booked = results.filter(r => r.booking).length;
      const full = results.filter(r => r.failure === 'full').length;
      const failed = results.length - booked - full;
      bookAllFailed = failed > 0;
      if (results.some(r => r.failure === 'signedOut')) {
        bookAllResult = bookingFailureMessage('signedOut', 'book');
        return;
      }
      bookAllResult = [
        `Booket ${booked} ${booked === 1 ? 'dag' : 'dager'}.`,
        full > 0 ? `${full} ${full === 1 ? 'dag' : 'dager'} ble fulle før bookingen gikk gjennom.` : '',
        failed > 0 ? `${failed} ${failed === 1 ? 'dag' : 'dager'} kunne ikke bookes. Prøv igjen.` : '',
      ].filter(Boolean).join(' ');

      try {
        $bookingDays = await GetBookingDays(fetch);
      } catch (ex) {
        console.error(ex);
      }
    } finally {
      isBookingAll = false;
    }
  }
</script>

<div class="container">
	<h2>Book parkering</h2>

  {#if CHARGERS_ENABLED && $location.assignsSpaces}
    <label class="checkbox-label charger">
      <input type="checkbox" bind:checked={$wantsCharger} aria-describedby="charger-hint" />
      <span>Jeg trenger lader</span>
      <span id="charger-hint" class="charger-hint">Får annen type plass hvis ingen er ledig</span>
    </label>
  {/if}

  {#if canBookAll}
    <div class="book-all">
      <Button
        style={{
          backgroundColor: '--transparent',
          hoverColor: '--neutral-30',
          color: '--neutral-100',
          border: '2px solid var(--primary-60)',
          boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.2)',
          disabledOpacity: 1,
          disabledBackgroundColor: '--transparent',
          disabledColor: '--neutral-60',
        }}
        disabled={bookableWeekdays.length === 0}
        loading={isBookingAll}
        on:buttonClick={bookAllWeekdays}
      >
        <span class="book-all-label">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2"/>
            <path d="M3 10H21M8 3V7M16 3V7M9 15L11 17L15 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Book alle ledige hverdager
        </span>
      </Button>
      {#if bookAllResult}
        <p class="hint" class:error={bookAllFailed} role={bookAllFailed ? 'alert' : 'status'}>{bookAllResult}</p>
      {/if}
    </div>
  {/if}

  <div class="days">
    {#each $bookingDays as bookingDay, i (bookingDay.date)}
      <BookedDate {bookingDay} style={dateStyles[i]} />
    {/each}
  </div>

  {#if weeklyRelease}
    <p class="hint">Neste ukes plasser kan bookes fra {WEEKDAY_NAMES[weeklyRelease.weekday]} kl. {weeklyRelease.hour}:00.</p>
  {/if}
</div>

<style>
	/* One gap for everything on the page, so spacing stays consistent */
	.container {
		display: flex;
		align-items: center;
		flex-direction: column;
		gap: 16px;
		margin: 10px 0;
	}

	h2 {
		font-size: 20px;
		font-weight: 700;
		margin: 0;
		padding: 0;
	}

  .days {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
  }

  /* Checkbox centred on the label line, helper text underneath aligned with the label */
  .charger {
    align-self: flex-start;
    margin: 0;
    color: var(--neutral-100);
    align-items: center;
    row-gap: 4px;
  }

  .charger input {
    transform: none;
  }

  .charger-hint {
    grid-column: 2;
    font-size: 15px;
    color: var(--neutral-70);
  }

  .hint {
    align-self: flex-start;
    margin: 0;
    font-size: 15px;
    color: var(--neutral-70);
  }

  .book-all {
    width: 100%;
    pointer-events: all;
  }

  .hint.error {
    color: var(--error);
  }

  .book-all .hint {
    margin-top: 8px;
  }

  .book-all-label {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-weight: 600;
  }
</style>
