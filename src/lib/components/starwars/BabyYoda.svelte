<script lang="ts">
	import '../../../styles/babyYoda.scss';
	import ShyCharacter from '$lib/components/shy/ShyCharacter.svelte';
	import { starWarsCrawl } from '$lib/stores/stores';

	const ESCAPES_FOR_CRAWL = 3;
	let escapes = 0;

	// Easter egg: flicking Grogu around three times toggles the opening crawl
	function onFlick() {
		escapes++;
		if (escapes % ESCAPES_FOR_CRAWL === 0) starWarsCrawl.update((on) => !on);
	}
</script>

<ShyCharacter variant="shy-baby-yoda" flickable on:flick={onFlick}>
	<svg class="grogu" viewBox="-6 -2 212 112" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<defs>
			<!-- Thick black sticker outline around the whole character -->
			<filter id="grogu-outline" x="-10%" y="-10%" width="120%" height="120%">
				<feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="thick" />
				<feFlood flood-color="#111" />
				<feComposite in2="thick" operator="in" result="outline" />
				<feMerge>
					<feMergeNode in="outline" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
			<clipPath id="grogu-pram-front">
				<rect x="0" y="71" width="200" height="40" />
			</clipPath>
			<clipPath id="grogu-pram-inner">
				<ellipse cx="100" cy="55" rx="56" ry="45" />
			</clipPath>
		</defs>

		<g filter="url(#grogu-outline)">
			<!-- Pram back -->
			<ellipse cx="100" cy="53" rx="62" ry="50" fill="#5a5a5a" />
			<ellipse cx="100" cy="56" rx="52" ry="43" fill="#7d7d7d" />

			<!-- Ears -->
			<path d="M66 46 Q34 36 6 38 Q30 62 64 72 Z" fill="#8dc63f" />
			<path d="M60 50 Q38 44 19 43 Q36 58 59 66 Z" fill="#e8737a" />
			<path d="M134 46 Q166 36 194 38 Q170 62 136 72 Z" fill="#8dc63f" />
			<path d="M140 50 Q162 44 181 43 Q164 58 141 66 Z" fill="#e8737a" />

			<!-- Head -->
			<ellipse cx="100" cy="56" rx="41" ry="33" fill="#8dc63f" />
			<path d="M97 24 Q101 17 108 16 Q104 20 104 24 Z" fill="#8dc63f" />
			<path d="M70 44 Q80 30 98 27" stroke="#a6d965" stroke-width="3" stroke-linecap="round" fill="none" />

			<!-- Face -->
			<g class="shy-eye">
				<circle cx="82" cy="59" r="8.5" fill="#111" />
				<circle cx="84.8" cy="56" r="2.6" fill="white" />
			</g>
			<g class="shy-eye">
				<circle cx="118" cy="59" r="8.5" fill="#111" />
				<circle cx="120.8" cy="56" r="2.6" fill="white" />
			</g>
			<path d="M96 66 Q100 69.5 104 66" stroke="#111" stroke-width="1.6" stroke-linecap="round" fill="none" />

			<!-- Pram front -->
			<g clip-path="url(#grogu-pram-front)">
				<ellipse cx="100" cy="53" rx="62" ry="50" fill="#5a5a5a" />
				<ellipse cx="100" cy="55" rx="56" ry="45" fill="#9a9a9a" />
				<rect x="40" y="88" width="120" height="20" fill="#858585" clip-path="url(#grogu-pram-inner)" />
			</g>
			<rect x="88" y="88" width="24" height="10" rx="1.5" fill="#6a6a6a" />
			<path d="M96 89 V97 M104 89 V97" stroke="#9a9a9a" stroke-width="1.5" />

			<!-- Robe -->
			<rect x="58" y="69" width="84" height="8" rx="4" fill="#8b5a3c" />

			<!-- Hands -->
			<ellipse class="shy-wave" cx="88" cy="78" rx="8.5" ry="6" fill="#8dc63f" />
			<ellipse cx="112" cy="78" rx="8.5" ry="6" fill="#8dc63f" />
		</g>
	</svg>
</ShyCharacter>
