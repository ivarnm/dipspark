<svg
	class="lightsabers"
	width="48"
	height="48"
	viewBox="0 0 64 64"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
>
	<defs>
		<!-- userSpaceOnUse: straight lines have a zero-size bounding box, which would clip the glow -->
		<filter id="saber-glow-wide" filterUnits="userSpaceOnUse" x="-8" y="-8" width="80" height="80">
			<feGaussianBlur stdDeviation="2.5" />
		</filter>
		<filter id="saber-glow-tight" filterUnits="userSpaceOnUse" x="-8" y="-8" width="80" height="80">
			<feGaussianBlur stdDeviation="1.2" />
		</filter>
		<linearGradient id="saber-hilt-h" x1="0" y1="28" x2="0" y2="36" gradientUnits="userSpaceOnUse">
			<stop offset="0" stop-color="#e4e7ea" />
			<stop offset="0.5" stop-color="#9aa1a8" />
			<stop offset="1" stop-color="#4b5056" />
		</linearGradient>
		<linearGradient id="saber-hilt-v" x1="28" y1="0" x2="36" y2="0" gradientUnits="userSpaceOnUse">
			<stop offset="0" stop-color="#e4e7ea" />
			<stop offset="0.5" stop-color="#9aa1a8" />
			<stop offset="1" stop-color="#4b5056" />
		</linearGradient>
	</defs>

	<!-- Red saber (horizontal), hilt on the left -->
	<g class="saber red">
		<g class="glow">
			<line x1="13" y1="32" x2="60" y2="32" stroke="#ff1a1a" stroke-width="8" stroke-linecap="round" filter="url(#saber-glow-wide)" />
			<line x1="13" y1="32" x2="60" y2="32" stroke="#ff3b3b" stroke-width="5" stroke-linecap="round" filter="url(#saber-glow-tight)" />
		</g>
		<line x1="13" y1="32" x2="60" y2="32" stroke="#ff8a8a" stroke-width="4" stroke-linecap="round" />
		<line x1="13" y1="32" x2="60" y2="32" stroke="white" stroke-width="2.2" stroke-linecap="round" />
		<rect x="3" y="29.5" width="9" height="5" rx="1" fill="url(#saber-hilt-h)" />
		<rect x="4.5" y="29.5" width="1.2" height="5" fill="#2b2e33" />
		<rect x="6.5" y="29.5" width="1.2" height="5" fill="#2b2e33" />
		<rect x="8.5" y="30.5" width="2" height="1.5" rx="0.5" fill="#c0392b" />
		<rect x="11" y="28.5" width="3" height="7" rx="0.8" fill="#2b2e33" />
	</g>

	<!-- Blue saber (vertical), hilt at the bottom -->
	<g class="saber blue">
		<g class="glow">
			<line x1="32" y1="51" x2="32" y2="4" stroke="#1a8cff" stroke-width="8" stroke-linecap="round" filter="url(#saber-glow-wide)" />
			<line x1="32" y1="51" x2="32" y2="4" stroke="#3ba7ff" stroke-width="5" stroke-linecap="round" filter="url(#saber-glow-tight)" />
		</g>
		<line x1="32" y1="51" x2="32" y2="4" stroke="#8fd0ff" stroke-width="4" stroke-linecap="round" />
		<line x1="32" y1="51" x2="32" y2="4" stroke="white" stroke-width="2.2" stroke-linecap="round" />
		<rect x="29.5" y="52" width="5" height="9" rx="1" fill="url(#saber-hilt-v)" />
		<rect x="29.5" y="57" width="5" height="1.2" fill="#2b2e33" />
		<rect x="29.5" y="59" width="5" height="1.2" fill="#2b2e33" />
		<rect x="30.5" y="53.5" width="1.5" height="2" rx="0.5" fill="#2980b9" />
		<rect x="28.5" y="50" width="7" height="3" rx="0.8" fill="#2b2e33" />
	</g>
</svg>

<style>
	.lightsabers {
		overflow: visible;
		display: block;
	}

	.glow {
		opacity: 0.6;
		mix-blend-mode: screen;
		animation: saber-hum 1.6s ease-in-out infinite;
	}

	.blue .glow {
		animation-delay: -0.8s;
	}

	@keyframes saber-hum {
		0%, 100% { opacity: 0.6; }
		45% { opacity: 0.5; }
		50% { opacity: 0.58; }
		55% { opacity: 0.45; }
	}

	@media (prefers-reduced-motion: reduce) {
		.glow {
			animation: none;
		}
	}
</style>
