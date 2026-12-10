<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { invalidateAll } from '$app/navigation';
  import { SetLocation } from '$lib/Api';
  import { bookingDays, user } from '$lib/stores/stores';
  import styles from '$lib/Styles';
  import Button from '$lib/components/Button.svelte';

  export let locations: { id: string, name: string }[];
  export let currentLocationId: string | null = null;

  const dispatch = createEventDispatcher();

  let savingLocationId: string | null = null;
  let error = '';

  $: currentLocation = locations.find(l => l.id === currentLocationId);
  $: upcomingBookings = currentLocationId
    ? $bookingDays.filter(day => day.bookings.some(b => b.user.id === $user?.id)).length
    : 0;
  $: isLocked = !!currentLocationId && !!$user?.hasPermanentParkingSpot;

  const select = async (locationId: string) => {
    if (savingLocationId) return;
    if (locationId === currentLocationId) {
      dispatch('done');
      return;
    }
    savingLocationId = locationId;
    error = '';
    const ok = await SetLocation(fetch, locationId);
    if (ok) {
      await invalidateAll();
      dispatch('done');
    } else {
      error = 'Kunne ikke lagre lokasjon. Prøv igjen.';
    }
    savingLocationId = null;
  }
</script>

<div class="container">
  <h2>Velg lokasjon</h2>
  {#if isLocked}
    <p>Du har fast parkeringsplass i {currentLocation?.name}. Kontakt en administrator for å bytte lokasjon.</p>
  {:else}
    <p>Hvor parkerer du? Valget lagres, og du kan endre det senere i menyen.</p>
    {#if upcomingBookings > 0}
      <p class="warning">
        Du har {upcomingBookings} {upcomingBookings === 1 ? 'kommende booking' : 'kommende bookinger'} i {currentLocation?.name}.
        {upcomingBookings === 1 ? 'Den beholdes' : 'De beholdes'} hvis du bytter.
      </p>
    {/if}
  {/if}

  <div class="options">
    {#each locations as location (location.id)}
      <Button
        style={location.id === currentLocationId ? styles.button.secondary : styles.button.neutral}
        loading={savingLocationId === location.id}
        disabled={isLocked && location.id !== currentLocationId}
        on:buttonClick={() => select(location.id)}
      >
        {location.name}
      </Button>
    {/each}
  </div>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</div>

<style>
  .container {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: 10px 0;
    pointer-events: all;
  }

  h2 {
    font-size: 20px;
    font-weight: 700;
    margin: 0;
    padding: 0;
  }

  p {
    color: var(--neutral-70);
    text-align: center;
  }

  .warning {
    color: var(--neutral-100);
  }

  .error {
    color: var(--error);
  }

  .options {
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: 100%;
    margin-top: 10px;
  }
</style>
