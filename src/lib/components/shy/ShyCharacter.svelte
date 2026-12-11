<script lang="ts">
	// Credit to https://codepen.io/anthonysimone/pen/JmRKzz
	import { createEventDispatcher, onDestroy, onMount } from 'svelte';
	import '../../../styles/shyCharacter.scss';
	import ShyCharacter from '$lib/components/shy/ShyCharacter';

	/** Extra class on the scene, used to scope character-specific styles (e.g. star colors). */
	export let variant = '';
	/** Grab and flick the character around instead of it escaping. */
	export let flickable = false;

	const dispatch = createEventDispatcher<{ runaway: void; flick: void }>();

	let sceneEl: HTMLElement;
	let character: ShyCharacter | null = null;

	onMount(() => {
		character = new ShyCharacter(sceneEl, {
			onRunAway: () => dispatch('runaway'),
			flickable,
			onFlick: () => dispatch('flick')
		});
		character.start();
	});

	onDestroy(() => {
		character?.destroy();
		character = null;
	});
</script>

<div bind:this={sceneEl} class="scene-container stars-out {variant}">
	<div class="character-container">
		<div class="shy-character">
			<slot />
		</div>
		<div class="stars">
			<div class="star color-a pointy star-1"><div class="star-element"></div></div>
			<div class="star color-a pointy star-2"><div class="star-element"></div></div>
			<div class="star color-b pointy star-3"><div class="star-element"></div></div>
			<div class="star color-b pointy star-4"><div class="star-element"></div></div>
			<div class="star color-c round star-5"><div class="star-element"></div></div>
			<div class="star color-c round star-6"><div class="star-element"></div></div>
		</div>
	</div>
	<div class="shadow-container">
		<div class="shadow"></div>
		<div class="shadow-bottom"></div>
	</div>
</div>
