import { reducedMotion } from '../lib/motion';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLADE_PATHS: ReadonlyArray<Record<string, string>> = [
  {
    d: 'M 0,-18 C 15,-45 58,-87 94,-102 C 112,-67 91,-28 43,-8 C 22,1 10,0 0,-18 Z',
    fill: 'url(#blade)',
    stroke: '#e4baff',
    'stroke-width': '2',
  },
  { d: 'M 8,-22 C 28,-49 61,-76 83,-88', fill: 'none', stroke: '#f1d9ff', 'stroke-width': '3', opacity: '.7' },
];
const BLADE_COUNT = 10;

const IDLE_SPEED = 14;
const STOP_SPEED = 0.5;
const MINING_SPEED = 22;
const POWER_SPEED = 46;
const MAX_SPEED = 1150;
const IMPULSE = 320;
const FRICTION = 1.35;
const MAX_SPARKS = 90;

export interface TurbineHandlers {
  /** Spin-up feedback for every impulse, programmatic ones included. */
  onImpulse(level: number): void;
  /** A press by the player, in coordinates local to the wrap; fires even while unpressable. */
  onPress?(x: number, y: number): void;
}

export interface TurbineElements {
  wrap: HTMLElement;
  orb: HTMLElement;
  rotor: SVGSVGElement;
  blades: SVGGElement;
  trails: SVGGElement[];
  fx: HTMLElement;
}

function fillBlades(group: SVGGElement): void {
  group.replaceChildren();
  for (let index = 0; index < BLADE_COUNT; index += 1) {
    const blade = document.createElementNS(SVG_NS, 'g');
    blade.setAttribute('transform', `rotate(${index * (360 / BLADE_COUNT)})`);
    for (const attributes of BLADE_PATHS) {
      const path = document.createElementNS(SVG_NS, 'path');
      Object.entries(attributes).forEach(([name, value]) => path.setAttribute(name, value));
      blade.append(path);
    }
    group.append(blade);
  }
}

export class TurbineEngine {
  private mining = false;
  private power = 0;
  private angle = 0;
  private velocity = IDLE_SPEED;
  private boost = -1;
  private clock = 0;
  private last = performance.now();
  private frameId = 0;
  private pressable = true;
  private frozen = false;
  private readonly cleanups: Array<() => void> = [];

  constructor(
    private readonly el: TurbineElements,
    private readonly handlers: TurbineHandlers,
  ) {
    fillBlades(el.blades);
    el.trails.forEach(fillBlades);
    this.bindInput();
    this.frameId = requestAnimationFrame(this.frame);
  }

  setMining(active: boolean, power: number): void {
    this.mining = active;
    this.power = Math.min(1, Math.max(0, power));
  }

  setPressable(pressable: boolean): void {
    this.pressable = pressable;
  }

  /** A frozen rotor stops instead of idling (a fast one coasts down first); unfreezing spins it up again. */
  setFrozen(frozen: boolean): void {
    this.frozen = frozen;
    if (frozen && this.velocity <= IDLE_SPEED) this.velocity = 0;
  }

  destroy(): void {
    cancelAnimationFrame(this.frameId);
    this.cleanups.forEach((cleanup) => cleanup());
    this.el.fx.replaceChildren();
  }

  private listen<K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void) {
    this.el.orb.addEventListener(type, handler);
    this.cleanups.push(() => this.el.orb.removeEventListener(type, handler));
  }

  private bindInput(): void {
    const release = () => this.el.orb.classList.remove('is-pressed');
    const press = (clientX?: number, clientY?: number) => {
      if (this.pressable) {
        this.el.orb.classList.add('is-pressed');
        this.impulse(clientX, clientY);
      }
      const { x, y } = this.local(clientX, clientY);
      this.handlers.onPress?.(x, y);
    };
    this.listen('pointerdown', (event) => {
      if (event.button > 0) return;
      press(event.clientX, event.clientY);
    });
    this.listen('pointerup', release);
    this.listen('pointerleave', release);
    this.listen('pointercancel', release);
    this.listen('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (event.repeat) return;
      press();
      setTimeout(release, 140);
    });
  }

  impulse(clientX?: number, clientY?: number): void {
    if (!reducedMotion) this.velocity = Math.min(MAX_SPEED, this.velocity + IMPULSE);
    const { x, y } = this.local(clientX, clientY);
    this.ring();
    this.sparks(x, y);
    this.handlers.onImpulse(this.velocity / MAX_SPEED);
  }

  /** Floating label (the tap reward) rising from a point local to the wrap. */
  float(text: string, x?: number, y?: number): void {
    const rect = this.el.wrap.getBoundingClientRect();
    const label = document.createElement('span');
    label.className = 'tap-float';
    label.textContent = text;
    label.style.left = `${x ?? rect.width / 2}px`;
    label.style.top = `${y ?? rect.height / 2}px`;
    // Easing is per segment: an easing on the whole animation would squeeze the visible phase into a blink.
    const keyframes: Keyframe[] = reducedMotion
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }]
      : [
          { transform: 'translate(-50%, -50%) scale(0.7)', opacity: 0, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          { transform: 'translate(-50%, -130%) scale(1.05)', opacity: 1, offset: 0.15, easing: 'ease-out' },
          { transform: 'translate(-50%, -220%) scale(1)', opacity: 1, offset: 0.6, easing: 'ease-in' },
          { transform: 'translate(-50%, -300%) scale(1)', opacity: 0 },
        ];
    this.animate(label, keyframes, { duration: 1000, easing: 'linear' });
  }

  private local(clientX?: number, clientY?: number): { x: number; y: number } {
    const rect = this.el.wrap.getBoundingClientRect();
    return {
      x: clientX === undefined ? rect.width / 2 : clientX - rect.left,
      y: clientY === undefined ? rect.height / 2 : clientY - rect.top,
    };
  }

  private animate(node: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions): void {
    this.el.fx.append(node);
    node.animate(keyframes, options).onfinish = () => node.remove();
  }

  private ring(): void {
    const ring = document.createElement('span');
    ring.className = 'tap-ring';
    this.animate(
      ring,
      [
        { transform: 'scale(0.86)', opacity: 0.9 },
        { transform: 'scale(1.32)', opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }

  private sparks(x: number, y: number): void {
    if (this.el.fx.childElementCount >= MAX_SPARKS) return;
    this.flash(x, y);
    const count = Math.min(12, MAX_SPARKS - this.el.fx.childElementCount);
    for (let index = 0; index < count; index += 1) {
      const spark = document.createElement('i');
      spark.className = index % 3 === 0 ? 'spark blue' : 'spark';
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.5;
      const distance = 54 + Math.random() * 80;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const rotate = `rotate(${angle}rad)`;
      this.animate(
        spark,
        [
          { transform: `translate(-50%, -50%) ${rotate} scaleX(1.3)`, opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) ${rotate} scaleX(0.25)`, opacity: 0 },
        ],
        { duration: 520 + Math.random() * 380, easing: 'cubic-bezier(0.12, 0.8, 0.3, 1)' },
      );
    }
  }

  private flash(x: number, y: number): void {
    const flash = document.createElement('span');
    flash.className = 'tap-flash';
    flash.style.left = `${x}px`;
    flash.style.top = `${y}px`;
    this.animate(
      flash,
      [
        { transform: 'scale(0.3)', opacity: 1 },
        { transform: 'scale(1.6)', opacity: 0 },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  }

  private readonly frame = (now: number): void => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.clock += dt;

    const cruiseSpeed = MINING_SPEED + this.power * POWER_SPEED;
    const cruise = this.mining ? cruiseSpeed * (1 + 0.12 * Math.sin(this.clock * 0.9)) : IDLE_SPEED;
    const target = reducedMotion || this.frozen ? 0 : cruise;
    this.velocity = target + (this.velocity - target) * Math.exp(-FRICTION * dt);
    if (this.frozen && Math.abs(this.velocity) < STOP_SPEED) this.velocity = 0;
    this.angle = (this.angle + this.velocity * dt) % 360;
    this.el.rotor.style.transform = `rotate(${this.angle.toFixed(2)}deg)`;

    const boost = Math.min(1, Math.max(0, (this.velocity - cruiseSpeed) / (MAX_SPEED * 0.65)));
    if (Math.abs(boost - this.boost) > 0.004) {
      this.boost = boost;
      this.el.wrap.style.setProperty('--boost', boost.toFixed(3));
      this.el.trails.forEach((trail, index) => {
        trail.setAttribute('opacity', (boost * (0.42 / (index + 1))).toFixed(3));
        trail.setAttribute('transform', `rotate(${(-this.velocity * 0.02 * (index + 1)).toFixed(2)})`);
      });
    }
    this.frameId = requestAnimationFrame(this.frame);
  };
}
