<script lang="ts">
  import { goto } from '$app/navigation';
  import LocationPicker from '$lib/components/LocationPicker.svelte';

  export let data;
</script>

<LocationPicker
  locations={data.locations ?? []}
  currentLocationId={data.user?.locationId ?? null}
  on:done={() => goto('/')}
/>
