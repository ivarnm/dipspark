<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { user, location, bookingDays, wantsCharger } from "$lib/stores/stores"
  import { BookDay, DeleteBooking, GetBookingDays } from '$lib/Api'
  import styles from '$lib/Styles'
  import DateFormat from "$lib/helpers/DateFormat"
  import BookingUtils from "$lib/helpers/BookingUtils"
  import Button from '$lib/components/Button.svelte';
  import ExpandableButton from "$lib/components/ExpandableButton.svelte";
  import ParkingMap from '$lib/components/ParkingMap.svelte';
	import type { BookingDay } from '$lib/model/models';

  export let bookingDay: BookingDay;
  export let style;

  // Names shown on small screens before "Vis alle" in locations with many spaces
  const COLLAPSED_NAMES = 8;

  let isProcessing = false;
  let isFull = false;
  let showMap = false;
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

  const bookDay = async () => {
    if (isProcessing) return; 
    isProcessing = true;
    isFull = false;
    const result = await BookDay(fetch, {
      userId: $user.id,
      date: bookingDay.date,
      isCancellationBooking: $user.hasPermanentParkingSpot,
      ...(assignsSpaces ? { wantsCharger: $wantsCharger } : {}),
    });
    if (result && result !== 'full') {
      bookingDay.bookings.push(result);
      const bookingIndex = $bookingDays.findIndex(bd => bd.date == bookingDay.date);
      $bookingDays[bookingIndex] = bookingDay;
    } else {
      isFull = result === 'full';
      $bookingDays = await GetBookingDays(fetch);
    }
    
    isProcessing = false;
  }

  const deleteBooking = async () => {
    if (isProcessing) return; 
    isProcessing = true;
    const bookingToDelete = bookingDay.bookings.find(booking => booking.user.id == $user.id);
    if (!bookingToDelete) {
      isProcessing = false;
      return;
    };
    await DeleteBooking(fetch, bookingToDelete.id);
    bookingDay.bookings = bookingDay.bookings.filter(booking => booking.id != bookingToDelete.id);
    const bookingIndex = $bookingDays.findIndex(bd => bd.date == bookingDay.date);
    $bookingDays[bookingIndex] = bookingDay;
    showMap = false;
    isProcessing = false;
  }

</script>
<div class="container">
  <ExpandableButton {style} on:buttonClick={handleClick}>
    <div slot="button" class="booked-date">
      <p class="date">{formattedDate ? formattedDate : "Ugyldig dato"}</p>
      {#if mySpace}
        <p class="free-spots" aria-label="Din plass: {mySpace.label}{mySpace.hasCharger ? ', med lader' : ''}">
          {mySpace.label}{#if mySpace.hasCharger}<span class="bolt" aria-hidden="true">⚡</span>{/if}
        </p>
      {:else if assignsSpaces}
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
          {#if mySpace && $location.mapUrl}
            <button class="link" on:click={() => (showMap = !showMap)} aria-expanded={showMap}>
              {showMap ? 'Skjul kart' : 'Vis på kart'}
            </button>
          {/if}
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

      {#if isFull}
        <p class="notice" role="alert">Det ble fullt før bookingen din gikk gjennom.</p>
      {/if}

      {#if showMap && mySpace && $location.mapUrl}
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
    margin: 14px 0;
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
    margin: 0 0 12px 0;
  }

  .book-button {
    height: 37px;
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
