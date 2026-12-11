type Options = { enabled: boolean; speed: number };

const LINE_HEIGHT = 16;
const FRICTION = 0.94;
const MIN_VELOCITY = 0.05;

/**
 * Replaces native wheel/touch scrolling on an element with a slowed-down version.
 * Used by the Star Wars crawl, where the tilted plane makes native scrolling far too fast.
 * Touch scrolling keeps a bit of momentum after the finger is lifted.
 * Gestures on elements with their own `touch-action` (e.g. a pannable map, or draggable Grogu)
 * are left to the browser, so they behave as they do outside the crawl.
 */
export function slowScroll(node: HTMLElement, options: Options) {
	let { enabled, speed } = options;
	let lastY = 0;
	let lastTime = 0;
	let velocity = 0; // px per ms, in scrolled distance
	let frame = 0;
	// Whether the current touch gesture is ours to scroll
	let tracking = false;

	const ownsGestures = (target: EventTarget | null) => {
		for (let el = target instanceof Element ? target : null; el && el !== node; el = el.parentElement) {
			const touchAction = getComputedStyle(el).touchAction;
			if (touchAction !== 'auto' && touchAction !== 'manipulation') return true;
		}
		return false;
	};

	const stopMomentum = () => {
		cancelAnimationFrame(frame);
		frame = 0;
	};

	const onWheel = (e: WheelEvent) => {
		// Already handled, e.g. pinch-zooming the map
		if (!enabled || e.defaultPrevented) return;
		e.preventDefault();
		stopMomentum();
		const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * LINE_HEIGHT : e.deltaY;
		node.scrollTop += delta * speed;
	};

	const onTouchStart = (e: TouchEvent) => {
		if (!enabled) return;
		stopMomentum();
		tracking = e.touches.length === 1 && !ownsGestures(e.target);
		if (!tracking) return;
		lastY = e.touches[0].clientY;
		lastTime = e.timeStamp;
		velocity = 0;
	};

	const onTouchMove = (e: TouchEvent) => {
		if (!enabled || !tracking) return;
		e.preventDefault();
		const y = e.touches[0].clientY;
		const delta = (lastY - y) * speed;
		const dt = Math.max(e.timeStamp - lastTime, 1);
		node.scrollTop += delta;
		velocity = delta / dt;
		lastY = y;
		lastTime = e.timeStamp;
	};

	const onTouchEnd = () => {
		if (!enabled || !tracking) return;
		tracking = false;
		let previous = performance.now();
		const step = (now: number) => {
			const dt = now - previous;
			previous = now;
			node.scrollTop += velocity * dt;
			velocity *= Math.pow(FRICTION, dt / 16);
			frame = Math.abs(velocity) > MIN_VELOCITY ? requestAnimationFrame(step) : 0;
		};
		frame = requestAnimationFrame(step);
	};

	node.addEventListener('wheel', onWheel, { passive: false });
	node.addEventListener('touchstart', onTouchStart, { passive: true });
	node.addEventListener('touchmove', onTouchMove, { passive: false });
	node.addEventListener('touchend', onTouchEnd);

	return {
		update(next: Options) {
			({ enabled, speed } = next);
			if (!enabled) stopMomentum();
		},
		destroy() {
			stopMomentum();
			node.removeEventListener('wheel', onWheel);
			node.removeEventListener('touchstart', onTouchStart);
			node.removeEventListener('touchmove', onTouchMove);
			node.removeEventListener('touchend', onTouchEnd);
		}
	};
}
