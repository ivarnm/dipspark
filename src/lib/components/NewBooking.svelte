<script lang="ts">
  import { bookingDays, location, user, wantsCharger } from '$lib/stores/stores'
  import styles from '$lib/Styles'
  import BookingUtils from "$lib/helpers/BookingUtils"
	import BookedDate from '$lib/components/BookedDate.svelte';
	import type { BookingDay } from '$lib/model/models';

  const haveBookedDay = (bookingDay: BookingDay) => {
    return bookingDay.bookings.find(booking => booking.user.id == $user.id);
  }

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
</script>

<div class="container">
	<h2>Book parkering</h2>

  {#if $location.assignsSpaces}
    <label class="checkbox-label charger">
      <input type="checkbox" bind:checked={$wantsCharger} />
      Jeg trenger lader
    </label>
    <p class="hint">Er det ikke ledig plass av typen du ønsker, får du en av de andre.</p>
  {/if}

	{#each $bookingDays as bookingDay, i (bookingDay.date)}
    <div class="booked-date">
      <BookedDate {bookingDay} style={dateStyles[i]} />
    </div>
	{/each}
</div>

<style>
	.container {
		display: flex;
		align-items: center;
		flex-direction: column;
		margin: 10px 0;
	}

	h2 {
		font-size: 20px;
		font-weight: 700;
		margin: 0;
		padding: 0;
	}

  .booked-date {
    width: 100%;
  }

  .charger {
    align-self: flex-start;
    color: var(--neutral-100);
  }

  .hint {
    align-self: flex-start;
    margin: 8px 0 0 0;
    font-size: 15px;
    color: var(--neutral-70);
  }
</style>
