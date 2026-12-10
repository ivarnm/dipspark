<script lang="ts" context="module">
  // Fetched on first use and shared between all map instances; the browser caches the file too
  const maps = new Map<string, Promise<string>>();

  function loadMap(url: string): Promise<string> {
    if (!maps.has(url)) {
      const request = fetch(url).then(response => {
        if (!response.ok) throw new Error(`Could not load map ${url}`);
        return response.text();
      });
      request.catch(() => maps.delete(url));
      maps.set(url, request);
    }
    return maps.get(url)!;
  }
</script>

<script lang="ts">
  import { afterUpdate, onMount } from 'svelte';
  import type { ParkingSpace } from '$lib/model/models';

  export let mapUrl: string;
  // Active spaces at the location; all other spaces in the garage are shown as unavailable
  export let spaces: ParkingSpace[];
  export let takenLabels: string[] = [];
  export let myLabel: string | null = null;

  // Area shown around your space, in map units. Spaces are ~42x96, so labels stay readable on a ~330px wide phone.
  const CROP_WIDTH = 360;
  const CROP_HEIGHT = 300;

  let container: HTMLDivElement;
  let markup = '';
  let failed = false;
  let showWholeGarage = !myLabel;

  onMount(async () => {
    try {
      markup = await loadMap(mapUrl);
    } catch {
      failed = true;
    }
  });

  afterUpdate(() => {
    const svg = container?.querySelector('svg');
    if (!svg) return;

    const active = new Map(spaces.map(s => [s.label, s]));
    const taken = new Set(takenLabels);
    svg.querySelectorAll<SVGGElement>('g.spot').forEach(spot => {
      const space = active.get(spot.id);
      spot.classList.toggle('active', !!space);
      spot.classList.toggle('charger', !!space?.hasCharger);
      spot.classList.toggle('taken', !!space && taken.has(spot.id) && spot.id !== myLabel);
      spot.classList.toggle('mine', !!space && spot.id === myLabel);
    });

    svg.dataset.fullViewBox ??= svg.getAttribute('viewBox') ?? '';
    svg.setAttribute('viewBox', showWholeGarage ? svg.dataset.fullViewBox : cropAround(svg, myLabel));
    svg.setAttribute('aria-label', myLabel ? `Parkeringskart. Din plass er ${myLabel}.` : 'Parkeringskart');
  });

  function cropAround(svg: SVGSVGElement, label: string | null): string {
    const full = svg.dataset.fullViewBox!;
    const rect = label ? svg.querySelector(`g.spot[id="${CSS.escape(label)}"] rect`) : null;
    if (!rect) return full;

    const [fx, fy, fw, fh] = full.split(/\s+/).map(Number);
    const cx = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
    const cy = Number(rect.getAttribute('y')) + Number(rect.getAttribute('height')) / 2;
    const x = Math.min(Math.max(cx - CROP_WIDTH / 2, fx), fx + fw - CROP_WIDTH);
    const y = Math.min(Math.max(cy - CROP_HEIGHT / 2, fy), fy + fh - CROP_HEIGHT);
    return `${x} ${y} ${CROP_WIDTH} ${CROP_HEIGHT}`;
  }
</script>

<div class="parking-map">
  {#if failed}
    <p class="error">Kunne ikke laste kartet.</p>
  {:else if !markup}
    <p class="loading">Laster kart …</p>
  {:else}
    <div class="scroll" class:whole={showWholeGarage}>
      <div class="map" bind:this={container}>{@html markup}</div>
    </div>

    <div class="footer">
      <ul class="legend" aria-label="Forklaring">
        {#if myLabel}<li><span class="swatch mine"></span>Din plass</li>{/if}
        <li><span class="swatch free"></span>Ledig</li>
        <li><span class="swatch taken"></span>Opptatt</li>
        <li><span class="swatch unavailable"></span>Ikke DIPS</li>
        <li><span class="bolt" aria-hidden="true">⚡</span>Lader</li>
      </ul>
      {#if myLabel}
        <button class="toggle" on:click={() => (showWholeGarage = !showWholeGarage)}>
          {showWholeGarage ? 'Vis min plass' : 'Vis hele garasjen'}
        </button>
      {/if}
    </div>
  {/if}
</div>

<style lang="scss">
  .parking-map {
    // Colours used by the stairwell hatch pattern and the entrance label in the SVG
    --kjerne: var(--neutral-30);
    --kjerne-strek: var(--neutral-40);
    --rute: var(--neutral-70);

    margin: 10px 0;
    pointer-events: all;
  }

  .scroll {
    border-radius: 5px;
    overflow: hidden;
    background: var(--neutral-10);
  }

  // The whole garage is wide; on small screens it gets a readable minimum width and can be scrolled sideways
  .scroll.whole {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;

    .map {
      min-width: 640px;
    }
  }

  .map :global(svg) {
    display: block;
    width: 100%;
    height: auto;
    font-family: inherit;
  }

  .map :global(.gulv) { fill: var(--neutral-10); stroke: var(--neutral-70); stroke-width: 3; }
  .map :global(.bane) { fill: var(--neutral-30); opacity: 0.35; }
  .map :global(.midtlinje) { fill: none; stroke: var(--neutral-30); stroke-width: 2; stroke-dasharray: 10 9; }
  .map :global(.rampe) { fill: var(--neutral-30); stroke: var(--neutral-70); stroke-width: 2; }
  .map :global(.rampe-pil) { fill: none; stroke: var(--neutral-70); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
  .map :global(.kjerne rect) { fill: url(#skravur); stroke: var(--neutral-40); stroke-width: 1.5; }
  .map :global(.kjerne text) { fill: var(--neutral-60); font-size: 13px; font-weight: 600; text-anchor: middle; }
  .map :global(.k-under) { font-size: 16px; }
  .map :global(.bay) { fill: none; }

  // Spaces that aren't DIPS spaces all look the same, regardless of owner
  .map :global(.spot rect) { fill: var(--neutral-30); stroke: var(--neutral-40); stroke-width: 1.6; opacity: 0.8; }
  .map :global(.spot text),
  .map :global(.spot .ikon) { display: none; }

  .map :global(.spot.active rect) { fill: var(--secondary-70); stroke: var(--secondary-80); opacity: 1; }
  .map :global(.spot.active text) {
    display: inline;
    fill: var(--black);
    font-size: 12px;
    font-weight: 700;
    text-anchor: middle;
    dominant-baseline: central;
  }
  .map :global(.spot.active.charger .ikon) { display: inline; }
  .map :global(.spot.active .ikon) { fill: var(--black); }

  .map :global(.spot.taken rect) { fill: var(--neutral-40); stroke: var(--neutral-60); }
  .map :global(.spot.taken text),
  .map :global(.spot.taken .ikon) { fill: var(--neutral-70); }

  .map :global(.spot.mine rect) { fill: var(--primary-70); stroke: var(--primary-80); stroke-width: 5; }
  .map :global(.spot.mine text),
  .map :global(.spot.mine .ikon) { fill: var(--neutral-0); }

  .footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    margin-top: 8px;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 14px;
    color: var(--neutral-70);
    text-shadow: none;

    li {
      display: flex;
      align-items: center;
      gap: 5px;
      color: inherit;
      text-shadow: none;
    }
  }

  .swatch {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    border: 1px solid;

    &.mine { background: var(--primary-70); border-color: var(--primary-80); }
    &.free { background: var(--secondary-70); border-color: var(--secondary-80); }
    &.taken { background: var(--neutral-40); border-color: var(--neutral-60); }
    &.unavailable { background: var(--neutral-30); border-color: var(--neutral-40); opacity: 0.8; }
  }

  .toggle {
    min-height: 44px;
    padding: 0 12px;
    font-size: 16px;
    color: var(--neutral-100);
    text-decoration: underline;
  }

  .loading, .error {
    margin: 0;
    font-size: 16px;
    color: var(--neutral-70);
  }

  .error {
    color: var(--error);
  }
</style>
