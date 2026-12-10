type Timer = ReturnType<typeof setTimeout>;

/**
 * Drives a "shy" character scene: it idles and blinks/waves, and when the user
 * hovers, clicks or focuses it, it escapes into the ground and reappears at a
 * random position on the screen.
 *
 * Expected markup inside the scene element (see ShyCharacter.svelte):
 * `.shy-character`, `.shy-eye` (blinks), `.shy-wave` (waves) and `.shadow-container`.
 */
export default class ShyCharacter {
  scene: HTMLElement;
  private readonly template: HTMLElement;
  // Reappear in the same container, so it stays inside e.g. the Star Wars crawl
  private readonly container: HTMLElement;
  private isEscaping = false;
  private destroyed = false;
  private activityInterval: ReturnType<typeof setInterval> | null = null;
  private timeouts = new Set<Timer>();

  constructor(el: HTMLElement, private readonly onRunAway?: () => void) {
    this.scene = el;
    this.template = el.cloneNode(true) as HTMLElement;
    this.container = el.parentElement ?? document.body;
  }

  start() {
    this.hover();
    this.startActivity();
    this.prepareEscape();
  }

  destroy() {
    this.destroyed = true;
    this.stopActivity();
    this.timeouts.forEach(clearTimeout);
    this.timeouts.clear();
    this.scene.remove();
  }

  private get character() {
    return this.scene.querySelector<HTMLElement>('.shy-character');
  }

  private get eyes() {
    return this.scene.querySelectorAll<HTMLElement>('.shy-eye');
  }

  private get waveHand() {
    return this.scene.querySelector<HTMLElement>('.shy-wave');
  }

  private get shadow() {
    return this.scene.querySelector<HTMLElement>('.shadow-container');
  }

  private later(fn: () => void, ms: number) {
    const timeout = setTimeout(() => {
      this.timeouts.delete(timeout);
      if (!this.destroyed) fn();
    }, ms);
    this.timeouts.add(timeout);
  }

  private stopActivity() {
    if (this.activityInterval !== null) {
      clearInterval(this.activityInterval);
      this.activityInterval = null;
    }
  }

  blink() {
    this.eyes.forEach((eye) => eye.classList.add('blink'));
    this.later(() => this.eyes.forEach((eye) => eye.classList.remove('blink')), 50);
  }

  wave() {
    this.waveHand?.classList.add('waving');
    this.later(() => this.waveHand?.classList.remove('waving'), 500);
  }

  hover() {
    this.character?.classList.add('hover');
  }

  startActivity() {
    this.stopActivity();
    this.activityInterval = setInterval(() => {
      switch (Math.floor(Math.random() * 4)) {
        case 0:
          this.blink();
          this.later(() => this.blink(), 400);
          this.later(() => this.blink(), 1300);
          break;
        case 1:
          this.wave();
          break;
        default:
          break;
      }
    }, 7000);
  }

  prepareEscape() {
    const escape = () => this.runAway();
    this.scene.addEventListener('click', escape);
    this.scene.addEventListener('mouseover', escape);
    this.scene.addEventListener('focus', escape);
  }

  runAway() {
    if (this.isEscaping) return;

    this.stopActivity();
    this.isEscaping = true;
    this.onRunAway?.();
    this.scene.classList.add('run-away', 'move-stars-in');
    this.scene.classList.remove('stars-out');
    this.later(() => {
      this.shadow?.classList.add('disappear');
      this.later(() => this.reset(), Math.floor(Math.random() * 1000) + 500);
    }, 450);
  }

  private reset() {
    this.scene.remove();
    this.scene = this.template.cloneNode(true) as HTMLElement;
    this.isEscaping = false;
    this.scene.classList.remove('stars-out');
    this.scene.style.position = 'fixed';
    this.scene.style.left = `${((Math.random() * (window.innerWidth - 140)) / window.innerWidth) * 100}%`;
    this.scene.style.top = `${((Math.random() * (window.innerHeight - 110)) / window.innerHeight) * 100}%`;
    this.scene.classList.add('descend');
    this.shadow?.classList.add('disappear');
    this.container.append(this.scene);
    this.enter();
  }

  private enter() {
    this.later(() => this.shadow?.classList.remove('disappear'), 5);
    this.later(() => {
      this.scene.classList.remove('descend');
      this.scene.classList.add('stars-out', 'move-stars-out');
    }, 600);
    this.later(() => this.start(), 1200);
  }
}
