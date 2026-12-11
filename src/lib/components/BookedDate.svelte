<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { user, location, bookingDays, wantsCharger } from "$lib/stores/stores"
  import { BookDay, DeleteBooking, GetBookingDays, bookingFailureMessage } from '$lib/Api'
  import styles from '$lib/Styles'
  import DateFormat from "$lib/helpers/DateFormat"
  import BookingUtils from "$lib/helpers/BookingUtils"
  import Button from '$lib/components/Button.svelte';
  import ExpandableButton from "$lib/components/ExpandableButton.svelte";
  import ParkingMap from '$lib/components/ParkingMap.svelte';
	import type { BookingDay } from '$lib/model/models';
	import { CHARGERS_ENABLED } from '$lib/constants';

  export let bookingDay: BookingDay;
  export let style;

  // Names shown on small screens before "Vis alle" in locations with many spaces
  const COLLAPSED_NAMES = 8;

  let isProcessing = false;
  let errorMessage = '';
  let showAllNames = false;

  const dispatch = createEventDispatcher();

  $: formattedDate = DateFormat.localeString(bookingDay.date);
  $: spotsLeft = () => BookingUtils.parkingSpotsLeft(bookingDay.bookings, $location);
  $: chargersLeft = BookingUtils.chargersLeft(bookingDay.bookings, $location);
  $: haveBooked = bookingDay.bookings.find(booking => booking.user.id == $user.id);
  $: mySpace = haveBooked?.parkingSpace ?? null;
  $: assignsSpaces = $location.assignsSpaces;
  $: sortedBookings = haveBooked
    ? [haveBooked, ...bookingDay.bookings.filter(b => b.id !== haveBooked.id)]
    : bookingDay.bookings;
  $: hiddenNames = assignsSpaces ? Math.max(sortedBookings.length - COLLAPSED_NAMES, 0) : 0;

  const handleClick = () => {
    dispatch('buttonClick');
  };

  // Keeps the current list if the refresh itself fails
  const refreshBookingDays = async () => {
    try {
      $bookingDays = await GetBookingDays(fetch);
    } catch (ex) {
      console.error(ex);
    }
  }

  const replaceBookingDay = () => {
    const bookingIndex = $bookingDays.findIndex(bd => bd.date == bookingDay.date);
    $bookingDays[bookingIndex] = bookingDay;
  }

  const bookDay = async () => {
    if (isProcessing) return;
    isProcessing = true;
    errorMessage = '';
    try {
      const result = await BookDay(fetch, {
        userId: $user.id,
        date: bookingDay.date,
        isCancellationBooking: $user.hasPermanentParkingSpot,
        ...(CHARGERS_ENABLED && assignsSpaces ? { wantsCharger: $wantsCharger } : {}),
      });
      if (result.booking) {
        bookingDay.bookings.push(result.booking);
        replaceBookingDay();
      } else {
        errorMessage = bookingFailureMessage(result.failure, 'book');
        // The day may have filled up or been booked from another tab, so show the current state
        if (result.failure !== 'signedOut') await refreshBookingDays();
      }
    } finally {
      isProcessing = false;
    }
  }

  const deleteBooking = async () => {
    if (isProcessing) return;
    const bookingToDelete = bookingDay.bookings.find(booking => booking.user.id == $user.id);
    if (!bookingToDelete) return;
    isProcessing = true;
    errorMessage = '';
    try {
      const failure = await DeleteBooking(fetch, bookingToDelete.id);
      if (failure) {
        errorMessage = bookingFailureMessage(failure, 'delete');
        if (failure === 'forbidden') await refreshBookingDays();
        return;
      }
      bookingDay.bookings = bookingDay.bookings.filter(booking => booking.id != bookingToDelete.id);
      replaceBookingDay();
    } finally {
      isProcessing = false;
    }
  }

</script>
<div class="container">
  <ExpandableButton {style} on:buttonClick={handleClick}>
    <div slot="button" class="booked-date">
      <p class="date">{formattedDate ? formattedDate : "Ugyldig dato"}</p>
      {#if mySpace}
        <p class="free-spots" aria-label="Din plass: {mySpace.label}{CHARGERS_ENABLED && mySpace.hasCharger ? ', med lader' : ''}">
          {mySpace.label}{#if CHARGERS_ENABLED && mySpace.hasCharger}<span class="bolt" aria-hidden="true">⚡</span>{/if}
        </p>
      {:else if CHARGERS_ENABLED && assignsSpaces}
        <p class="free-spots stacked" aria-label="{spotsLeft()} ledige, {chargersLeft} med lader">
          <span>{spotsLeft()}</span>
          <span class="chargers" aria-hidden="true">⚡{chargersLeft}</span>
        </p>
      {:else}
        <p class="free-spots">{spotsLeft()}</p>
      {/if}
    </div>
    <div slot="expanded">
      {#if haveBooked}
        <div class="actions">
          <div class="book-button">
            <Button style={{...styles.button.primary, padding: '0 15px', minWidth: '185px'}} on:buttonClick={deleteBooking} loading={isProcessing}>
              {haveBooked.isCancellationBooking ? 'Fjern kansellering' : 'Fjern reservasjon'}
            </Button>
          </div>
        </div>
      {:else if spotsLeft() > 0}
        <div class="actions">
          <div class="book-button">
            <Button style={{...styles.button.primary, padding: '0 15px', minWidth: '185px'}} on:buttonClick={bookDay} loading={isProcessing}>
              Book
            </Button>
          </div>
        </div>
      {/if}

      {#if errorMessage}
        <p class="notice" role="alert">{errorMessage}</p>
      {/if}

      {#if mySpace && $location.mapUrl}
        <ParkingMap
          mapUrl={$location.mapUrl}
          spaces={$location.spaces}
          takenLabels={bookingDay.bookings.flatMap(b => b.parkingSpace ? [b.parkingSpace.label] : [])}
          myLabel={mySpace.label}
        />
      {/if}

      <ul class="names" class:spaces={assignsSpaces} class:collapsed={hiddenNames > 0 && !showAllNames}>
        {#each sortedBookings as booking, i (booking.id)}
          <li class:overflow={i >= COLLAPSED_NAMES}>
            {#if booking.parkingSpace}
              <span class="space">{booking.parkingSpace.label}</span>
            {/if}
            <span class="name" style="text-decoration: {booking.isCancellationBooking ? 'line-through' : 'none'};">{booking.user.name}</span>
          </li>
        {/each}
      </ul>
      {#if hiddenNames > 0 && !showAllNames}
        <button class="link show-all" on:click={() => (showAllNames = true)}>Vis alle ({sortedBookings.length})</button>
      {/if}
    </div>
  </ExpandableButton>
</div>

<style>
  .container {
    width: 100%;
    pointer-events: all;
  }

  .booked-date {
    display: flex;
    justify-content: space-between;
  }

  p {
    font-size: 20px;
    margin: 0;
    padding: 4px 0;
    text-shadow: none;
  }
  
  .name {
    color: var(--neutral-100); 
  }

  .date {
    width: 100%;
  }

  .free-spots {
    border-left: 1px solid;
    padding: 4px 5px 4px 10px;
    white-space: nowrap;
  }

  .free-spots.stacked {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 0;
    padding-bottom: 0;
    line-height: 1.1;
  }

  .chargers {
    font-size: 14px;
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
    margin: 0 0 16px 0;
  }

  .book-button {
    min-width: 130px;
  }

  .link {
    min-height: 37px;
    padding: 0 8px;
    font-size: 18px;
    color: var(--neutral-100);
    text-decoration: underline;
  }

  .notice {
    font-size: 16px;
    color: var(--error);
  }

  .names {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .names li {
    font-size: 20px;
    padding: 4px 0;
    color: var(--neutral-100);
    text-shadow: none;
  }

  .names.spaces li {
    display: flex;
    gap: 10px;
    align-items: baseline;
    font-size: 18px;
  }

  .space {
    min-width: 3.6em;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .show-all {
    margin-top: 4px;
  }

  /* Phones: only the first names until "Vis alle". Wider screens: everyone, in two columns. */
  @media (max-width: 479px) {
    .names.collapsed li.overflow {
      display: none;
    }
  }

  @media (min-width: 480px) {
    .names.spaces {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 16px;
    }

    .show-all {
      display: none;
    }
  }
</style>
