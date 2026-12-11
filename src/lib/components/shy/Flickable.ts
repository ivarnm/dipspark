type Sample = { x: number; y: number; t: number };
type Rect = { left: number; top: number; right: number; bottom: number };

// Speeds are in px per ms (in the element's own coordinate space)
const MAX_SPEED = 6;
const MIN_FLICK_SPEED = 0.5;
const STOP_SPEED = 0.02;
// Fraction of the speed kept after one second of gliding
const FRICTION_PER_SECOND = 0.3;
const BOUNCINESS = 0.8;
const VELOCITY_WINDOW_MS = 100;
const MAX_TILT_DEG = 25;

export type FlickableOptions = {
  /** Element whose bounding box is used for collisions. Defaults to the element itself. */
  hitbox?: () => Element | null;
  onGrab?: () => void;
  /** Called on release with a speed fast enough to count as a flick. */
  onFlick?: () => void;
  onBounce?: () => void;
  /** Called when the element has come to rest after being thrown. */
  onRest?: () => void;
};

/**
 * Lets the user grab an element with mouse or touch, drag it, and flick it around.
 * The element glides with friction and bounces off the edges of the screen.
 *
 * It's positioned (fixed) within its containing block, which may be transformed, like the
 * tilted Star Wars crawl. Collisions are therefore checked both against the containing
 * block and against where the element actually ends up on screen. If the containing block
 * changes mid-flight (e.g. the crawl starting), it carries on from the same spot on screen.
 */
export default class Flickable {
  private x = 0;
  private y = 0;
  // Unclamped position while dragging, so flicking into a wall still bounces off it
  private rawX = 0;
  private rawY = 0;
  private vx = 0;
  private vy = 0;
  private positioned = false;
  private block: HTMLElement | null;
  private pointerId: number | null = null;
  private lastPointer = { x: 0, y: 0 };
  private samples: Sample[] = [];
  private frame: number | null = null;
  private lastFrameTime = 0;
  private lastScreenRect: DOMRect | null = null;
  private hitboxInsets: Rect = { left: 0, top: 0, right: 0, bottom: 0 };

  constructor(private readonly el: HTMLElement, private readonly options: FlickableOptions = {}) {
    this.block = this.fixedContainingBlock();
    el.classList.add('flickable');
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointercancel', this.onPointerUp);
    el.addEventListener('dragstart', this.preventDefault);
    window.addEventListener('resize', this.onResize);
  }

  destroy() {
    this.stop();
    this.el.removeEventListener('pointerdown', this.onPointerDown);
    this.el.removeEventListener('pointermove', this.onPointerMove);
    this.el.removeEventListener('pointerup', this.onPointerUp);
    this.el.removeEventListener('pointercancel', this.onPointerUp);
    this.el.removeEventListener('dragstart', this.preventDefault);
    window.removeEventListener('resize', this.onResize);
  }

  private preventDefault = (e: Event) => e.preventDefault();

  /** The element fixed positioning is relative to, or null for the viewport. */
  private fixedContainingBlock(): HTMLElement | null {
    for (let node = this.el.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (
        style.transform !== 'none' ||
        style.perspective !== 'none' ||
        style.filter !== 'none' ||
        /layout|paint|strict|content/.test(style.contain) ||
        /transform|perspective|filter/.test(style.willChange)
      ) {
        return node;
      }
    }
    return null;
  }

  /** The element's own pixels per screen pixel, at its current place on screen. */
  private screenScale(rect: { width: number; height: number }) {
    return {
      x: rect.width ? this.el.offsetWidth / rect.width : 1,
      y: rect.height ? this.el.offsetHeight / rect.height : 1
    };
  }

  /**
   * Handles the containing block changing under the element (e.g. the crawl toggling),
   * by moving it back to where it was on screen, with the same on-screen speed.
   */
  private syncBlock() {
    const block = this.fixedContainingBlock();
    if (block === this.block) return;
    this.block = block;
    const before = this.lastScreenRect;
    if (!this.positioned || !before) return;

    const oldScale = this.screenScale(before);
    const screenVx = this.vx / oldScale.x;
    const screenVy = this.vy / oldScale.y;
    // The new block may be transformed in any way, so home in on the old screen position
    for (let i = 0; i < 5; i++) {
      this.render();
      const rect = this.el.getBoundingClientRect();
      const scale = this.screenScale(rect);
      const dx = (before.left - rect.left) * scale.x;
      const dy = (before.top - rect.top) * scale.y;
      this.x += dx;
      this.y += dy;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) break;
    }
    this.render();
    const newScale = this.screenScale(this.el.getBoundingClientRect());
    this.vx = screenVx * newScale.x;
    this.vy = screenVy * newScale.y;
    this.rawX = this.x;
    this.rawY = this.y;
  }

  private hitboxElement() {
    return this.options.hitbox?.() ?? this.el;
  }

  /** Visible part of the element, as insets from the element's box (in its own pixels). */
  private measureInsets(): Rect {
    const box = this.el.getBoundingClientRect();
    const inner = this.hitboxElement().getBoundingClientRect();
    if (!box.width || !box.height) return { left: 0, top: 0, right: 0, bottom: 0 };
    const sx = this.el.offsetWidth / box.width;
    const sy = this.el.offsetHeight / box.height;
    return {
      left: Math.max(0, (inner.left - box.left) * sx),
      top: Math.max(0, (inner.top - box.top) * sy),
      right: Math.max(0, (box.right - inner.right) * sx),
      bottom: Math.max(0, (box.bottom - inner.bottom) * sy)
    };
  }

  /** Switches from the element's initial layout position to fixed, without it jumping. */
  private ensurePositioned() {
    if (this.positioned) return;
    if (this.block) {
      let x = 0;
      let y = 0;
      let node: HTMLElement | null = this.el;
      while (node && node !== this.block) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      this.x = x;
      this.y = y;
    } else {
      const rect = this.el.getBoundingClientRect();
      this.x = rect.left;
      this.y = rect.top;
    }
    this.el.style.position = 'fixed';
    this.el.style.right = 'auto';
    this.el.style.bottom = 'auto';
    this.positioned = true;
    this.render();
  }

  private render() {
    this.el.style.left = `${this.x}px`;
    this.el.style.top = `${this.y}px`;
    const tilt = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, this.vx * 15));
    this.el.style.transform = tilt ? `rotate(${tilt}deg)` : '';
    this.lastScreenRect = this.el.getBoundingClientRect();
  }

  /** Keeps the element inside its containing block. Returns whether it bounced. */
  private collideWithBlock(bounce: boolean) {
    const insets = this.hitboxInsets;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let maxRight = this.el.offsetWidth - insets.right;
    let maxBottom = this.el.offsetHeight - insets.bottom;
    if (this.block) {
      const overflowY = getComputedStyle(this.block).overflowY;
      const scrolls = overflowY !== 'visible' && overflowY !== 'clip';
      width = this.block.clientWidth;
      height = scrolls ? this.block.scrollHeight : this.block.clientHeight;
      // Sticking out would grow the block's scrollable area, letting it creep further each time
      maxRight = this.el.offsetWidth;
      maxBottom = this.el.offsetHeight;
    }
    const minX = -insets.left;
    const minY = -insets.top;
    const maxX = Math.max(minX, width - maxRight);
    const maxY = Math.max(minY, height - maxBottom);
    let bounced = false;

    if (this.x < minX || this.x > maxX) {
      this.x = Math.max(minX, Math.min(maxX, this.x));
      if (bounce) {
        this.vx = -this.vx * BOUNCINESS;
        bounced = true;
      }
    }
    if (this.y < minY || this.y > maxY) {
      this.y = Math.max(minY, Math.min(maxY, this.y));
      if (bounce) {
        this.vy = -this.vy * BOUNCINESS;
        bounced = true;
      }
    }
    return bounced;
  }

  /** Which screen edges the visible part of the element is past. */
  private offScreen() {
    const rect = this.hitboxElement().getBoundingClientRect();
    return {
      left: rect.left < 0,
      right: rect.right > window.innerWidth,
      top: rect.top < 0,
      bottom: rect.bottom > window.innerHeight
    };
  }

  /**
   * Undoes a move that takes the element (further) off screen, for each axis separately.
   * Returns which axes were undone.
   */
  private keepOnScreen(prevX: number, prevY: number, dx: number, dy: number) {
    const off = this.offScreen();
    const undoX = (off.left && dx < 0) || (off.right && dx > 0);
    const undoY = (off.top && dy < 0) || (off.bottom && dy > 0);
    if (undoX) this.x = prevX;
    if (undoY) this.y = prevY;
    if (undoX || undoY) this.render();
    return { undoX, undoY };
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || this.pointerId !== null) return;
    e.preventDefault();
    this.stop();
    this.syncBlock();
    this.ensurePositioned();
    this.pointerId = e.pointerId;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // Not capturable (e.g. synthetic events); dragging still works while over the element
    }
    this.el.classList.add('grabbing', 'thrown');

    this.vx = this.vy = 0;
    this.render();
    this.hitboxInsets = this.measureInsets();
    this.rawX = this.x;
    this.rawY = this.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.samples = [{ x: this.x, y: this.y, t: e.timeStamp }];
    this.options.onGrab?.();
  };

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    // Screen movement in the element's own pixels, which differ in e.g. the crawl's perspective
    const scale = this.screenScale(this.el.getBoundingClientRect());
    const dx = (e.clientX - this.lastPointer.x) * scale.x;
    const dy = (e.clientY - this.lastPointer.y) * scale.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };

    this.rawX += dx;
    this.rawY += dy;
    this.samples.push({ x: this.rawX, y: this.rawY, t: e.timeStamp });
    while (this.samples.length > 2 && e.timeStamp - this.samples[0].t > VELOCITY_WINDOW_MS) {
      this.samples.shift();
    }

    const prevX = this.x;
    const prevY = this.y;
    this.x += dx;
    this.y += dy;
    this.collideWithBlock(false);
    this.render();
    this.keepOnScreen(prevX, prevY, dx, dy);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.el.classList.remove('grabbing');
    if (this.el.hasPointerCapture(e.pointerId)) this.el.releasePointerCapture(e.pointerId);

    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const dt = e.timeStamp - first.t;
    // Holding still before letting go means no flick
    const recent = e.timeStamp - last.t < VELOCITY_WINDOW_MS;
    if (recent && dt > 0) {
      this.vx = (last.x - first.x) / dt;
      this.vy = (last.y - first.y) / dt;
    } else {
      this.vx = this.vy = 0;
    }
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > MAX_SPEED) {
      this.vx *= MAX_SPEED / speed;
      this.vy *= MAX_SPEED / speed;
    }

    if (speed >= MIN_FLICK_SPEED) this.options.onFlick?.();
    this.lastFrameTime = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  private step = (now: number) => {
    this.frame = null;
    this.syncBlock();
    // Cap the step so a background tab doesn't teleport the element
    const dt = Math.min(now - this.lastFrameTime, 50);
    this.lastFrameTime = now;

    const friction = Math.pow(FRICTION_PER_SECOND, dt / 1000);
    this.vx *= friction;
    this.vy *= friction;
    const prevX = this.x;
    const prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    let bounced = this.collideWithBlock(true);
    this.render();

    const { undoX, undoY } = this.keepOnScreen(prevX, prevY, this.vx, this.vy);
    if (undoX) this.vx = -this.vx * BOUNCINESS;
    if (undoY) this.vy = -this.vy * BOUNCINESS;
    bounced ||= undoX || undoY;
    if (bounced) this.options.onBounce?.();

    if (Math.hypot(this.vx, this.vy) < STOP_SPEED) {
      this.vx = this.vy = 0;
      this.render();
      this.options.onRest?.();
      return;
    }
    this.frame = requestAnimationFrame(this.step);
  };

  private stop() {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }

  private onResize = () => {
    if (!this.positioned) return;
    this.syncBlock();
    this.collideWithBlock(false);
    this.render();
  };
}
