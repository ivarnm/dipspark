<script lang="ts">
	import "../styles/fonts.css"
	import "../styles/themes.scss"
	import "../styles/global.scss"
	import { bookingDays, location, theme, user, wantsCharger } from '$lib/stores/stores'
	import Logo from "$lib/components/Logo.svelte";
	import Login from "$lib/components/Login.svelte";
	import UserDropdown from "$lib/components/UserDropdown.svelte"
	import ThemeSelector from "$lib/components/ThemeSelector.svelte";
	import ShyGhost from "$lib/components/halloween/ShyGhost.svelte";
	import Snow from "$lib/components/christmas/Snow.svelte";
	import BabyYoda from "$lib/components/starwars/BabyYoda.svelte";
	import PlusIcon from "$lib/components/PlusIcon.svelte";
	import LocationPicker from "$lib/components/LocationPicker.svelte";

	import { page } from "$app/stores"

	export let data;

	// Reactive so the stores are refreshed when the data is reloaded, e.g. after changing location
	$: if (data.location) location.set(data.location);
	$: if (data.bookingDays) bookingDays.set(data.bookingDays);
	$: if (data.user != null) user.set(data.user);
	$: if (data.user != null) wantsCharger.set(data.user.prefersCharger);

	$: isLoggedIn = !!data?.user;
	$: needsLocation = isLoggedIn && !data.user?.locationId;

	const isInfoPath = (p: string) => p.startsWith('/info/');
	$: path = $page.url.pathname;
	$: title = isInfoPath(path) ? 'DIPS Park - Info' : 'DIPS Park';
	$: isAnonymousPath = isInfoPath(path);
	$: isLoginPage = !isLoggedIn && !isAnonymousPath;
</script>

<svelte:head>
    <title>{title}</title>
</svelte:head>
<div>
	
	<header>
		<div class="navbar">
			<div class="brand">
				{#if !isLoginPage}
					<Logo />
				{/if}
				{#if isLoggedIn && data.location}
					<span class="location-name">{data.location.name}</span>
				{/if}
			</div>
			<div class="color">
				<ThemeSelector />
			</div>
			<div class="user">
				{#if isLoggedIn}
					<UserDropdown />
				{/if}
			</div>
		</div>
		{#if isLoginPage}
			<div class="logo-large">
				<Logo large />
			</div>
		{/if}
	</header>
	<main class:login={isLoginPage}>
		{#if needsLocation && !isAnonymousPath}
			<LocationPicker locations={data.locations ?? []} />
		{:else if isLoggedIn || isAnonymousPath}
			<slot />	
		{:else}
		 <Login/>
		{/if}
	</main>
	{#if isLoggedIn && !needsLocation && path === '/'}
		<PlusIcon />
	{/if}
	{#if !(isInfoPath(path) || path === '/admin/statistics')}
		{#if $theme === 'halloween'}
			<ShyGhost />
		{:else if $theme === 'starwars'}
			<BabyYoda />
		{/if}
	{/if}
	{#if  $theme === 'christmas' || $theme === 'winter'}
		<Snow />
	{/if}

	<div class="background"></div>
	<div class="background-overlay"></div>
</div>


<style lang="scss">
	header {
		display: flex;
		flex-direction: column;
		position: relative;
		z-index: 2;
		pointer-events: none;
	}

	.navbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 16px 30px 0 30px;
		gap: 2px;
		pointer-events: all;
	}

	.brand {
		display: flex;
		flex-direction: column;
		justify-content: center;
		flex: 1;
		min-width: 0;
	}

	.location-name {
		margin-top: 2px;
		color: var(--neutral-70);
		font-size: 15px;
	}

	.logo-large {
		margin-top: 42px;
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: all;
	}

	main {
		margin: 24px 30px 50px 30px;
		position: relative;
		z-index: 1;
		pointer-events: none;
	}

	main.login {
		margin-top: 50px;
	}

	:global(.halloween-theme), :global(.christmas-theme), :global(.winter-theme), :global(.starwars-theme) {
		.background {
			position: fixed;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			z-index: -3;
			background-size: cover;
			background-position: left;
			background-repeat: no-repeat;
		}

		.background-overlay {
			position: fixed;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			z-index: -2;
			background-color: rgba(0, 0, 0, 0.8);
		}
	}

	:global(.halloween-theme) {
		.background {
			background-image: url('/images/halloween/background.jpg');
		}
	}
	
	:global(.christmas-theme) {
		.background {
			background-image: url('/images/christmas/background.jpg');
		}

		.background-overlay {
			background-color: rgba(0, 0, 0, 0.3);
		}
	}

  :global(.winter-theme) {
    .background {
      background-image: url('/images/winter/background.png');
    }

    .background-overlay {
      background-color: rgba(0, 0, 0, 0.5);

		}
  }

	:global(.starwars-theme) {
		.background {
			background-image: url('/images/star_wars/background.png');
			background-position: center;
		}

		.background-overlay {
			display: none;
		}
	}
</style>
