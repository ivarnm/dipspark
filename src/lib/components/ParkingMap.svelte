<script lang="ts" context="module">
  // Fetched and sanitized on first use and shared between all map instances; the browser caches the file too
  const maps = new Map<string, Promise<SVGSVGElement>>();

  function loadMap(url: string): Promise<SVGSVGElement> {
    if (!maps.has(url)) {
      const request = fetchMap(url);
      request.catch(() => maps.delete(url));
      maps.set(url, request);
    }
    return maps.get(url)!;
  }

  async function fetchMap(url: string): Promise<SVGSVGElement> {
    // mapUrl comes from the database; only maps served by this app are allowed
    if (new URL(url, window.location.origin).origin !== window.location.origin) {
      throw new Error(`Map must be on the same origin: ${url}`);
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load map ${url}`);
    return sanitizeSvg(await response.text());
  }

  const UNSAFE_ELEMENTS = 'script, foreignObject, iframe, object, embed, use, image, a, animate, set';

  // Parses the SVG and removes anything that can run code or load external content,
  // so it can be inserted into the page without XSS risk (instead of {@html})
  function sanitizeSvg(text: string): SVGSVGElement {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.nodeName !== 'svg' || doc.querySelector('parsererror')) {
      throw new Error('Map is not a valid SVG');
    }
    svg.querySelectorAll(UNSAFE_ELEMENTS).forEach(element => element.remove());
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
      for (const { name } of [...element.attributes]) {
        const lower = name.toLowerCase();
        if (lower.startsWith('on') || lower === 'href' || lower === 'xlink:href') {
          element.removeAttribute(name);
        }
      }
    }
    return document.importNode(svg, true) as unknown as SVGSVGElement;
  }
</script>

<script lang="ts">
  import { afterUpdate, onMount } from 'svelte';
  import type { ParkingSpace } from '$lib/model/models';
  import { CHARGERS_ENABLED } from '$lib/constants';

  export let mapUrl: string;
  // Active spaces at the location; all other spaces in the garage are shown as unavailable
  export let spaces: ParkingSpace[];
  export let takenLabels: string[] = [];
  export let myLabel: string | null = null;

  const MIN_SCALE = 1;
  const MAX_SCALE = 5;
  // Starts a bit zoomed in around your space, so it is easy to spot on a phone
  const DEFAULT_SCALE = 1.6;
  const BUTTON_ZOOM_STEP = 1.5;

  type ViewBox = { x: number, y: number, w: number, h: number };

  let container: HTMLDivElement;
  let svg: SVGSVGElement | null = null;
  let template: SVGSVGElement | null = null;
  let failed = false;
  let full: ViewBox | null = null;
  let view: ViewBox | null = null;
  let scale = 1;
  let centeredOn: string | null | undefined = undefined;

  onMount(async () => {
    try {
      template = await loadMap(mapUrl);
    } catch (error) {
      console.error(error);
      failed = true;
    }
  });

  afterUpdate(() => {
    if (!container || !template) return;
    // Each map instance gets its own copy, since spaces are styled per booking day
    svg ??= container.appendChild(template.cloneNode(true) as SVGSVGElement);

    const active = new Map(spaces.map(s => [s.label, s]));
    const taken = new Set(takenLabels);
    svg.querySelectorAll<SVGGElement>('g.spot').forEach(spot => {
      const space = active.get(spot.id);
      spot.classList.toggle('active', !!space);
      spot.classList.toggle('charger', CHARGERS_ENABLED && !!space?.hasCharger);
      spot.classList.toggle('taken', !!space && taken.has(spot.id) && spot.id !== myLabel);
      spot.classList.toggle('mine', !!space && spot.id === myLabel);
    });
    svg.setAttribute('aria-label', myLabel ? `Parkeringskart. Din plass er ${myLabel}.` : 'Parkeringskart');

    if (!full) {
      const [x, y, w, h] = (svg.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      full = { x, y, w, h };
    }
    if (centeredOn !== myLabel) {
      centeredOn = myLabel;
      resetView();
    }
  });

  function resetView() {
    if (!full) return;
    const center = myLabel ? spaceCenter(myLabel) : null;
    if (center) {
      zoomTo(DEFAULT_SCALE, center.x, center.y);
    } else {
      zoomTo(1, full.x + full.w / 2, full.y + full.h / 2);
    }
  }

  function spaceCenter(label: string) {
    const rect = svg?.querySelector(`g.spot[id="${CSS.escape(label)}"] rect`);
    if (!rect) return null;
    return {
      x: Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2,
      y: Number(rect.getAttribute('y')) + Number(rect.getAttribute('height')) / 2,
    };
  }

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  // Shows the map at the given zoom level with (cx, cy) in the middle, kept inside the garage
  function zoomTo(newScale: number, cx: number, cy: number) {
    if (!full || !svg) return;
    scale = clamp(newScale, MIN_SCALE, MAX_SCALE);
    const w = full.w / scale;
    const h = full.h / scale;
    view = {
      x: clamp(cx - w / 2, full.x, full.x + full.w - w),
      y: clamp(cy - h / 2, full.y, full.y + full.h - h),
      w,
      h,
    };
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  }

  // Map coordinates of a point on screen
  function toMap(clientX: number, clientY: number) {
    const box = container.getBoundingClientRect();
    return {
      x: view!.x + ((clientX - box.left) / box.width) * view!.w,
      y: view!.y + ((clientY - box.top) / box.height) * view!.h,
    };
  }

  // Zooms so that the map point under (clientX, clientY) stays under it
  function zoomAround(newScale: number, clientX: number, clientY: number, anchor = toMap(clientX, clientY)) {
    if (!full || !view) return;
    const box = container.getBoundingClientRect();
    const s = clamp(newScale, MIN_SCALE, MAX_SCALE);
    const w = full.w / s;
    const h = full.h / s;
    const left = anchor.x - ((clientX - box.left) / box.width) * w;
    const top = anchor.y - ((clientY - box.top) / box.height) * h;
    zoomTo(s, left + w / 2, top + h / 2);
  }

  function zoomButton(factor: number) {
    if (!view) return;
    zoomTo(scale * factor, view.x + view.w / 2, view.y + view.h / 2);
  }

  // Pointer handling: one pointer drags the map (touch only sideways, so the page can still scroll),
  // two pointers pinch to zoom and move
  const pointers = new Map<number, { x: number, y: number }>();
  let pinch: { distance: number, scale: number, anchor: { x: number, y: number } } | null = null;

  function pinchState() {
    const [a, b] = [...pointers.values()];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return { mid, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  }

  function onPointerDown(event: PointerEvent) {
    if (!view) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    container.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      const { mid, distance } = pinchState();
      pinch = { distance, scale, anchor: toMap(mid.x, mid.y) };
    }
  }

  function onPointerMove(event: PointerEvent) {
    const previous = pointers.get(event.pointerId);
    if (!previous || !view) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size === 2 && pinch) {
      const { mid, distance } = pinchState();
      zoomAround(pinch.scale * (distance / pinch.distance), mid.x, mid.y, pinch.anchor);
    } else if (pointers.size === 1) {
      const box = container.getBoundingClientRect();
      const dx = ((event.clientX - previous.x) / box.width) * view.w;
      const dy = ((event.clientY - previous.y) / box.height) * view.h;
      zoomTo(scale, view.x + view.w / 2 - dx, view.y + view.h / 2 - dy);
    }
  }

  function onPointerUp(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
  }

  // Ctrl/⌘ + wheel, which is also what a trackpad pinch sends. A plain wheel keeps scrolling the page.
  function onWheel(event: WheelEvent) {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    zoomAround(scale * Math.exp(-event.deltaY * 0.01), event.clientX, event.clientY);
  }
</script>

<div class="parking-map">
  {#if failed}
    <p class="error">Kunne ikke laste kartet.</p>
  {:else if !template}
    <p class="loading">Laster kart …</p>
  {:else}
    <div class="frame">
      <div
        class="map"
        class:zoomed={scale > 1}
        bind:this={container}
        on:pointerdown={onPointerDown}
        on:pointermove={onPointerMove}
        on:pointerup={onPointerUp}
        on:pointercancel={onPointerUp}
        on:wheel={onWheel}
      ></div>

      <div class="zoom-controls">
        <button aria-label="Zoom inn" disabled={scale >= MAX_SCALE} on:click={() => zoomButton(BUTTON_ZOOM_STEP)}>+</button>
        <button aria-label="Zoom ut" disabled={scale <= MIN_SCALE} on:click={() => zoomButton(1 / BUTTON_ZOOM_STEP)}>−</button>
      </div>
    </div>

    <div class="footer">
      <ul class="legend" aria-label="Forklaring">
        {#if myLabel}<li><span class="swatch mine"></span>Din plass</li>{/if}
        <li><span class="swatch free"></span>Ledig</li>
        <li><span class="swatch taken"></span>Opptatt</li>
        <li><span class="swatch unavailable"></span>Ikke DIPS</li>
        {#if CHARGERS_ENABLED}<li><span class="bolt" aria-hidden="true">⚡</span>Lader</li>{/if}
      </ul>
      <button class="toggle" on:click={resetView}>Tilpass</button>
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

  .frame {
    position: relative;
    border-radius: 5px;
    overflow: hidden;
    background: var(--neutral-10);
  }

  .map {
    // One finger scrolls the page vertically; sideways drags and two-finger gestures move/zoom the map
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }

  .map.zoomed {
    cursor: grab;
  }

  .map.zoomed:active {
    cursor: grabbing;
  }

  .zoom-controls {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;

    button {
      width: 44px;
      height: 44px;
      font-size: 24px;
      line-height: 1;
      border-radius: 5px;
      background: var(--neutral-30);
      color: var(--neutral-100);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);

      &:disabled {
        opacity: 0.4;
        cursor: default;
      }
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
