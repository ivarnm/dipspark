<script lang="ts">
	import { tick } from "svelte";
	import { slowScroll } from "$lib/actions/slowScroll";
	import "../styles/fonts.css"
	import "../styles/themes.scss"
	import "../styles/global.scss"
	import { bookingDays, location, starWarsCrawl, theme, user, wantsCharger } from '$lib/stores/stores'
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
	$: if ($theme !== 'starwars') starWarsCrawl.set(false);

	let crawlPlane: HTMLElement;
	$: if ($starWarsCrawl && crawlPlane) {
		window.scrollTo({ top: 0, behavior: 'instant' });
		crawlPlane.scrollTop = 0;
		// So arrow keys / space scroll the crawl
		tick().then(() => crawlPlane.focus({ preventScroll: true }));
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') starWarsCrawl.set(false);
	}
</script>

<svelte:window on:keydown={onKeydown} />

<svelte:head>
    <title>{title}</title>
</svelte:head>
<div>
	<div class="crawl-stage" class:crawl={$starWarsCrawl}>
	<div class="crawl-plane" bind:this={crawlPlane} tabindex="-1" use:slowScroll={{ enabled: $starWarsCrawl, speed: 0.70 }}>
	<div class="crawl-content">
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
	<!-- Only positioned in crawl mode; otherwise its children position against the page as usual -->
	<div class="crawl-tail">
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
	</div>
	</div>
	</div>
	</div>
	{#if $starWarsCrawl}
		<p class="crawl-intro">A long time ago in a galaxy far,<br />far away....</p>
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
		align-items: flex-start;
		margin: 16px 30px 0 30px;
		gap: 2px;
		pointer-events: all;
	}

	.brand {
		display: flex;
		flex-direction: column;
		flex: 1;
		/* Matches the avatar button's padding so the logo lines up with the visible avatar */
		margin-top: 6px;
		min-width: 0;
	}

	.location-name {
		margin-top: 4px;
		color: var(--neutral-70);
		font-size: 18px;
	}

	.logo-large {
		margin-top: 42px;
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: all;
	}

	/*
	 * Star Wars crawl easter egg: the page content is laid on a fixed, tilted plane.
	 * The plane itself is the scroll container, so scrolling moves the text along
	 * the plane into the distance instead of moving the page.
	 */
	.crawl-plane:focus {
		outline: none;
	}

	.crawl-stage.crawl {
		position: fixed;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		perspective: 400px;
		perspective-origin: 50% 0%;
		mask-image: linear-gradient(to bottom, transparent 0%, black 40%);
		--neutral-70: #ffe81f;
		--neutral-100: #ffe81f;

		.crawl-plane {
			position: absolute;
			left: 0;
			right: 0;
			bottom: 0;
			height: 300vh;
			overflow-y: auto;
			overscroll-behavior: contain;
			scrollbar-width: none;
			transform-origin: 50% 100%;
			transform: rotateX(32deg);
			animation: crawl-tilt 2.5s ease-in-out 4s backwards;

			&::-webkit-scrollbar {
				display: none;
			}
		}

		.crawl-content {
			max-width: 600px;
			margin: 0 auto;
			/* Start with the text near the bottom of the screen, and allow it to scroll far into the distance */
			padding: calc(300vh - 70vh) 0 120vh;
			font-size: 1.15em;
			font-weight: 700;

			@media (min-width: 600px) {
				text-align: justify;
			}
		}

		/* The content fades in after the intro. Not the whole plane, so a flicked Grogu stays visible */
		header,
		main,
		.crawl-tail > :global(:not(.scene-container)) {
			animation: crawl-fade-in 2.5s ease-in-out 4s backwards;
		}

		/* Grogu and the + button ride along on the crawl below the content */
		.crawl-tail {
			position: relative;
			height: 300px;
		}

		:global(h1), :global(h2), :global(h3), :global(h4), :global(a), :global(li) {
			text-shadow: none;
		}
	}

	@keyframes crawl-tilt {
		from {
			transform: rotateX(0);
		}
	}

	@keyframes crawl-fade-in {
		from {
			opacity: 0;
		}
	}

	.crawl-intro {
		position: fixed;
		inset: 0;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		color: #4bd5ee;
		font-size: 28px;
		line-height: 1.4;
		z-index: 10;
		pointer-events: none;
		opacity: 0;
		animation: crawl-intro 4s ease-in-out forwards;
	}

	@keyframes crawl-intro {
		15%, 75% { opacity: 1; }
		100% { opacity: 0; }
	}

	@media (prefers-reduced-motion: reduce) {
		.crawl-stage.crawl .crawl-plane,
		.crawl-stage.crawl header,
		.crawl-stage.crawl main,
		.crawl-stage.crawl .crawl-tail > :global(:not(.scene-container)),
		.crawl-intro {
			animation-duration: 0.01s;
			animation-delay: 0s;
		}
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
