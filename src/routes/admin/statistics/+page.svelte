<script lang="ts">
	import ParkingSpotUtilization from '$lib/components/statistics/ParkingSpotUtilization.svelte';
	import Table from '$lib/components/statistics/Table.svelte';
	import { onMount } from 'svelte';
	import { GetThemeStatistics, GetAllBookings, GetUsers } from '$lib/Api';
	import Statistics from '$lib/helpers/Statistics';
	import { location } from '$lib/stores/stores';
	import type { BookingStatistic, ParkingLocation, ParkingSpotStatistic, ThemeStatistic } from '$lib/model/models.js';
	import Loader from '$lib/components/Loader.svelte';

	export let data;

	let selectedLocationId: string = $location?.id ?? data.locations[0]?.id;
	$: selectedLocation = data.locations.find(l => l.id === selectedLocationId);

	let isLoading = true;
	let error: string;
	let statistics: Statistics;
	let themeStatistics: ThemeStatistic[];
	let parkingSpotStatistics: ParkingSpotStatistic[];
	let weeklyBookingStatsistics: BookingStatistic[];
	let allTimeBookingStatistics: BookingStatistic[];
	

	// Themes are the same for all locations, so they are only loaded once
	onMount(async () => {
		try {
			themeStatistics = await GetThemeStatistics(fetch);
		}
		catch (ex) {
			console.error(ex);
			error = "Noe gikk galt under henting av data";
		}
	});

	$: if (selectedLocation) loadLocationStatistics(selectedLocation as ParkingLocation);
	$: sinceText = statistics
		? new Intl.DateTimeFormat('nb-NO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(statistics.startDate)
		: '';

	async function loadLocationStatistics(selected: ParkingLocation) {
		isLoading = true;
		error = '';
		try {
			const [bookings, users] = await Promise.all([GetAllBookings(fetch, selected.id), GetUsers(fetch, selected.id)]);
			// Ignore the result if another location was chosen while loading
			if (selected.id !== selectedLocationId) return;
			statistics = new Statistics(bookings, users, selected);
			parkingSpotStatistics = statistics.getParkingSpotStatistics();
			allTimeBookingStatistics = statistics.getBookingStatistics();
			weeklyBookingStatsistics = statistics.getWeeklyBookingStatistics();
		}
		catch (ex) {
			console.error(ex);
			error = "Noe gikk galt under henting av data";
		}
		isLoading = false;
	}
</script>

{#if data.locations.length > 1}
	<label class="location-select">
		<span>Lokasjon</span>
		<select bind:value={selectedLocationId}>
			{#each data.locations as option (option.id)}
				<option value={option.id}>{option.name}</option>
			{/each}
		</select>
	</label>
{/if}

{#if isLoading}
	<div class="loader">
		<Loader style={{color: '--neutral-70', size: '30px', thickness: '5px'}} />
	</div>
{:else if error}
	<p class="error">{error}</p>
{:else}
	<section>
		{#key selectedLocationId}
			<ParkingSpotUtilization parkingSpotUtilization={parkingSpotStatistics} totalSpots={selectedLocation?.totalSpots ?? 0} />
		{/key}
		
		<Table
			title="Bookinger siste 7 dager:"
			headers={['Bruker', 'Antall bookinger']}
			columns={['userName', 'bookings']}
			rows={weeklyBookingStatsistics}
		/>
		
		<Table
			title="Alle bookinger (siden {sinceText}):"
			headers={['Bruker', 'Antall bookinger']}
			columns={['userName', 'bookings']}
			rows={allTimeBookingStatistics}
		/>
		
		<Table
			title="Temaer:"
			headers={['Tema', 'Antall brukere']}
			columns={['label', 'users']}
			rows={themeStatistics}
		/>
	</section>
{/if}

<style>
	section {
		pointer-events: auto;
		display: flex;
		flex-direction: column;
		gap: 3rem;
		padding-bottom: 5rem;
	}

	.location-select {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-bottom: 2rem;
		color: var(--neutral-70);
		font-size: 18px;
		pointer-events: auto;
	}

	.location-select select {
		min-height: 44px;
		padding: 0 12px;
		font-size: 18px;
		border-radius: 5px;
		border: 1px solid var(--neutral-40);
		background: var(--neutral-30);
		color: var(--neutral-100);
	}

	.loader {
		display: flex;
		justify-content: center;
		align-items: center;
	}

	p.error {
		color: var(--error);
	}

</style>
