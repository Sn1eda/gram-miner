import { pulseClass } from './ui.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLADE =
  '<path d="M 0,-18 C 15,-45 58,-87 94,-102 C 112,-67 91,-28 43,-8 C 22,1 10,0 0,-18 Z" fill="url(#blade)" stroke="#e4baff" stroke-width="2"/>' +
  '<path d="M 8,-22 C 28,-49 61,-76 83,-88" fill="none" stroke="#f1d9ff" stroke-width="3" opacity=".7"/>';
const BLADE_COUNT = 10;
const BLADE_STEP = 360 / BLADE_COUNT;

const IDLE_SPEED = 14;
const MINING_SPEED = 22;
const MAX_SPEED = 1150;
const IMPULSE = 320;
const FRICTION = 1.35;
const MAX_FX = 80;
const STREAK_GOAL = 10;
const STREAK_WINDOW_MS = 1500;
const DRAG_THRESHOLD_PX = 8;
const HUB_RADIUS_PX = 22;
const BLADE_TICK_MS = 40;

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrapDegrees = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
const degreesAt = (x, y, cx, cy) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;

function fillBlades(group) {
  for (let index = 0; index < BLADE_COUNT; index += 1) {
    const blade = document.createElementNS(SVG_NS, 'g');
    blade.setAttribute('transform', `rotate(${index * BLADE_STEP})`);
    blade.innerHTML = BLADE;
    group.appendChild(blade);
  }
}

export class Turbine {
  constructor({ wrap, orb, rotor, blades, trails, fx, onTap, onBladePass, onFlick, onOverdrive, overdriveLabel }) {
    this.wrap = wrap;
    this.orb = orb;
    this.rotor = rotor;
    this.trails = trails;
    this.fx = fx;
    this.onTap = onTap;
    this.onBladePass = onBladePass;
    this.onFlick = onFlick;
    this.onOverdrive = onOverdrive;
    this.overdriveLabel = overdriveLabel;
    this.mining = false;
    this.angle = 0;
    this.velocity = IDLE_SPEED;
    this.boost = -1;
    this.clock = 0;
    this.last = performance.now();
    this.pointer = null;
    this.streak = 0;
    this.lastTap = 0;
    this.lastBladeTick = 0;

    fillBlades(blades);
    trails.forEach(fillBlades);
    trails.forEach((trail) => trail.setAttribute('display', 'none'));
    this.bindInput();
  }

  setMining(active) {
    this.mining = active;
  }

  bindInput() {
    const orb = this.orb;
    orb.addEventListener('pointerdown', (event) => this.pointerDown(event));
    orb.addEventListener('pointermove', (event) => this.pointerMove(event));
    orb.addEventListener('pointerup', (event) => this.pointerUp(event));
    orb.addEventListener('pointercancel', () => this.releasePointer());
    orb.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pulseClass(orb, 'is-pressed', 140);
      this.tap();
    });
  }

  pointerDown(event) {
    if (event.button > 0 || this.pointer) return;
    const rect = this.orb.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    this.pointer = {
      id: event.pointerId,
      cx,
      cy,
      startX: event.clientX,
      startY: event.clientY,
      angle: degreesAt(event.clientX, event.clientY, cx, cy),
      time: event.timeStamp,
      velocity: 0,
      travel: 0,
      dragging: false,
    };
    try {
      this.orb.setPointerCapture(event.pointerId);
    } catch {
      /* capture is best-effort */
    }
    this.orb.classList.add('is-pressed');
  }

  pointerMove(event) {
    const pointer = this.pointer;
    if (!pointer || event.pointerId !== pointer.id) return;
    const angle = degreesAt(event.clientX, event.clientY, pointer.cx, pointer.cy);

    if (!pointer.dragging) {
      if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) < DRAG_THRESHOLD_PX) return;
      pointer.dragging = true;
      pointer.angle = angle;
      pointer.time = event.timeStamp;
      this.streak = 0;
      this.orb.classList.remove('is-pressed');
      this.orb.classList.add('is-dragging');
      return;
    }

    const nearHub = Math.hypot(event.clientX - pointer.cx, event.clientY - pointer.cy) < HUB_RADIUS_PX;
    const delta = nearHub ? 0 : wrapDegrees(angle - pointer.angle);
    const seconds = Math.max(1, event.timeStamp - pointer.time) / 1000;
    pointer.velocity = pointer.velocity * 0.5 + (delta / seconds) * 0.5;
    pointer.angle = angle;
    pointer.time = event.timeStamp;

    if (reducedMotion) return;
    this.angle = (this.angle + delta + 360) % 360;
    this.velocity = clamp(pointer.velocity, -MAX_SPEED, MAX_SPEED);
    pointer.travel += delta;
    if (Math.abs(pointer.travel) >= BLADE_STEP) {
      pointer.travel %= BLADE_STEP;
      if (event.timeStamp - this.lastBladeTick > BLADE_TICK_MS) {
        this.lastBladeTick = event.timeStamp;
        this.onBladePass?.();
      }
    }
  }

  pointerUp(event) {
    const pointer = this.pointer;
    if (!pointer || event.pointerId !== pointer.id) return;
    if (pointer.dragging) {
      const stale = event.timeStamp - pointer.time > 90;
      const flick = stale ? pointer.velocity * 0.15 : pointer.velocity;
      if (!reducedMotion) this.velocity = clamp(flick, -MAX_SPEED, MAX_SPEED);
      const power = Math.abs(this.velocity) / MAX_SPEED;
      if (power > 0.4) this.ring();
      this.onFlick?.(power);
    } else {
      const rect = this.wrap.getBoundingClientRect();
      this.tap(event.clientX - rect.left, event.clientY - rect.top);
    }
    this.releasePointer();
  }

  releasePointer() {
    this.pointer = null;
    this.orb.classList.remove('is-pressed', 'is-dragging');
  }

  tap(x, y) {
    const now = performance.now();
    this.streak = now - this.lastTap <= STREAK_WINDOW_MS ? this.streak + 1 : 1;
    this.lastTap = now;
    if (this.streak >= STREAK_GOAL) {
      this.streak = 0;
      this.overdrive();
      return;
    }
    this.impulse(x, y);
  }

  impulse(x, y) {
    if (!reducedMotion) this.velocity = clamp(this.velocity + IMPULSE, -MAX_SPEED, MAX_SPEED);
    const rect = this.wrap.getBoundingClientRect();
    this.ring();
    this.sparks(x ?? rect.width / 2, y ?? rect.height / 2);
    this.onTap?.(Math.abs(this.velocity) / MAX_SPEED);
  }

  overdrive() {
    const direction = this.velocity < 0 ? -1 : 1;
    if (!reducedMotion) this.velocity = MAX_SPEED * direction;
    const rect = this.wrap.getBoundingClientRect();
    pulseClass(this.wrap, 'is-overdrive', 1300);
    this.shockwave(0);
    this.shockwave(170);
    this.spiral(rect.width / 2, rect.height / 2, direction);
    this.badge();
    this.onOverdrive?.();
  }

  spawn(tag, className, x, y) {
    const node = document.createElement(tag);
    node.className = className;
    if (x !== undefined) {
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
    }
    this.fx.append(node);
    return node;
  }

  play(node, keyframes, options) {
    const animation = node.animate(keyframes, options);
    animation.onfinish = () => node.remove();
    animation.oncancel = () => node.remove();
  }

  ring() {
    if (this.fx.childElementCount >= MAX_FX) return;
    this.play(
      this.spawn('span', 'tap-ring'),
      [
        { transform: 'scale(0.86)', opacity: 0.9 },
        { transform: 'scale(1.32)', opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }

  shockwave(delay) {
    this.play(
      this.spawn('span', 'shockwave'),
      [
        { transform: 'scale(0.9)', opacity: 0.95 },
        { transform: 'scale(1.95)', opacity: 0 },
      ],
      { duration: 950, delay, easing: 'cubic-bezier(0.15, 0.75, 0.25, 1)', fill: 'backwards' },
    );
  }

  sparks(x, y) {
    if (this.fx.childElementCount >= MAX_FX) return;
    this.play(
      this.spawn('span', 'tap-flash', x, y),
      [
        { transform: 'scale(0.3)', opacity: 1 },
        { transform: 'scale(1.6)', opacity: 0 },
      ],
      { duration: 420, easing: 'ease-out' },
    );
    const count = Math.min(12, MAX_FX - this.fx.childElementCount);
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.5;
      const distance = 54 + Math.random() * 80;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const rotate = `rotate(${angle}rad)`;
      this.play(
        this.spawn('i', index % 3 === 0 ? 'spark blue' : 'spark', x, y),
        [
          { transform: `translate(-50%, -50%) ${rotate} scaleX(1.3)`, opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) ${rotate} scaleX(0.25)`, opacity: 0 },
        ],
        { duration: 520 + Math.random() * 380, easing: 'cubic-bezier(0.12, 0.8, 0.3, 1)' },
      );
    }
  }

  spiral(cx, cy, direction) {
    const count = Math.min(28, MAX_FX - this.fx.childElementCount);
    for (let index = 0; index < count; index += 1) {
      const base = (Math.PI * 2 * index) / count;
      const frame = (radius, twist, scale, opacity) => {
        const angle = base + direction * twist;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const heading = angle + (direction * Math.PI) / 2;
        return {
          transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${heading}rad) scaleX(${scale})`,
          opacity,
        };
      };
      const reach = 165 + Math.random() * 30;
      this.play(
        this.spawn('i', index % 2 ? 'spark blue' : 'spark', cx, cy),
        [frame(46, 0, 0.6, 0), { ...frame(112, 0.6, 1.6, 1), offset: 0.32 }, frame(reach, 1.15, 0.3, 0)],
        { duration: 900 + Math.random() * 220, delay: index * 9, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'backwards' },
      );
    }
  }

  badge() {
    const node = this.spawn('span', 'fx-badge');
    node.textContent = this.overdriveLabel?.() || 'Overdrive';
    this.play(
      node,
      [
        { opacity: 0, transform: 'translate(-50%, 10px) scale(0.85)' },
        { opacity: 1, transform: 'translate(-50%, -6px) scale(1.04)', offset: 0.18 },
        { opacity: 1, transform: 'translate(-50%, -14px) scale(1)', offset: 0.72 },
        { opacity: 0, transform: 'translate(-50%, -28px) scale(0.98)' },
      ],
      { duration: 1500, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }

  tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.clock += dt;

    if (!this.pointer?.dragging) {
      const cruise = this.mining ? MINING_SPEED * (1 + 0.12 * Math.sin(this.clock * 0.9)) : IDLE_SPEED;
      const target = reducedMotion ? 0 : cruise;
      this.velocity = target + (this.velocity - target) * Math.exp(-FRICTION * dt);
      this.angle = (this.angle + this.velocity * dt + 360) % 360;
    }
    this.rotor.style.transform = `rotate(${this.angle.toFixed(2)}deg)`;

    const boost = clamp((Math.abs(this.velocity) - MINING_SPEED) / (MAX_SPEED * 0.65), 0, 1);
    if (Math.abs(boost - this.boost) > 0.004) {
      this.boost = boost;
      this.wrap.style.setProperty('--boost', boost.toFixed(3));
      const visible = boost > 0.01;
      this.trails.forEach((trail, index) => {
        trail.setAttribute('display', visible ? 'inline' : 'none');
        if (!visible) return;
        trail.setAttribute('opacity', (boost * (0.42 / (index + 1))).toFixed(3));
        trail.setAttribute('transform', `rotate(${(-this.velocity * 0.02 * (index + 1)).toFixed(2)})`);
      });
    }
  }
}
