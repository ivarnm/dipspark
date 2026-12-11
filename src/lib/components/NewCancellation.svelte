<script lang="ts">
  import { bookingDays, user } from '$lib/stores/stores'
  import { BookDay, DeleteBooking, GetBookingDays, bookingFailureMessage } from '$lib/Api'
  import DateFormat from '$lib/helpers/DateFormat'
  import type { BookingDay } from '$lib/model/models'
	import Button from './Button.svelte';
	import styles from '$lib/Styles';

  const booked = (bookingday: BookingDay) => bookingday.bookings.find(b => b.user.id == $user.id);

  let originalSelection: string[] = [];
  let selection: string[] = [];
  let isProcessing = false;
  let errorMessage = '';

  bookingDays.subscribe(value => {
    originalSelection = value.filter(b => booked(b)).map(b => b.date);
    
    selection = originalSelection;
  })

  $: isOriginalSelection = () => {
    return originalSelection.length === selection.length &&
      originalSelection.every((val, index) => val === selection[index]);
  }

  const submit = async () => {
    if (isProcessing) return;
    isProcessing = true;
    errorMessage = '';
    const boookingsToAdd = selection.filter(item => !originalSelection.includes(item));
    const bookingsToRemove = originalSelection.filter(item => !selection.includes(item));

    try {
      const addRequests = boookingsToAdd.map(date =>
        BookDay(fetch, {userId: $user.id, date: date, isCancellationBooking: true}).then(result => result.failure ?? null));
      const deleteRequests = bookingsToRemove.map(date => {
        const bookingId = $bookingDays.find(day => day.date == date)!.bookings.find(b => b.user.id == $user.id)!.id;
        return DeleteBooking(fetch, bookingId);
      });
      const failures = (await Promise.all([...addRequests, ...deleteRequests])).filter(f => f !== null);
      if (failures.includes('signedOut')) {
        errorMessage = bookingFailureMessage('signedOut', 'book');
        return;
      }
      if (failures.length > 0) {
        const total = addRequests.length + deleteRequests.length;
        errorMessage = `${failures.length} av ${total} endringer ble ikke lagret. Prøv igjen.`;
      }
      // Resets the checkboxes to what is actually saved
      $bookingDays = await GetBookingDays(fetch);
    }
    catch (ex) {
      console.error(ex);
      errorMessage = 'Noe gikk galt. Last inn siden på nytt for å se hva som ble lagret.';
    }
    finally {
      isProcessing = false;
    }
  }
</script>

<div class="container">
	<h2>Registrer ledig parkering</h2>
  
  <div class="bookings">
    {#each $bookingDays as bookingDay, i (bookingDay.date)}
      <div class="booked-date">
        <label class="checkbox-label">
          <input type="checkbox" bind:group={selection} value={bookingDay.date}/>
          {DateFormat.localeString(bookingDay.date)}
        </label>
      </div>
    {/each}
  </div>
  <div class="submit">
    <Button disabled={isOriginalSelection()} loading={isProcessing} on:buttonClick={submit} 
            style={{...styles.button.primary, disabledOpacity: 1, disabledBackgroundColor: '--neutral-40', disabledColor: '--neutral-70'}}>
        Bekreft
    </Button>
    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}
  </div>
</div>

<style>
	.container {
		display: flex;
		align-items: center;
		flex-direction: column;
		margin: 10px 0;
	}

  .bookings {
    color: var(--neutral-70);
  }

	h2 {
		font-size: 20px;
		font-weight: 700;
		margin: 0;
		padding: 0;
	}

  .error {
    margin: 10px 0 0 0;
    font-size: 16px;
    color: var(--error);
  }

  .submit {
    width: 100%;
    margin: 20px 0;
    pointer-events: all;
  }

  button {
    width: 100%;
    font-size: 20px;
    min-height: 53px;
    cursor: pointer;
    background-color: var(--primary-70);
    border: none;
    padding: 0 10px;
    color: var(--neutral-0);

    &:active {
      background-color: var(--primary-80);
    }

    &:disabled {
      background-color: var(--neutral-40);
      color: var(--neutral-70);
      cursor: default;
    }
  }


</style>