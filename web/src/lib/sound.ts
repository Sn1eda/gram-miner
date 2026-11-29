import { prefs } from '../state/prefs';
import { reducedMotion } from './motion';

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (reducedMotion || !prefs.get().sound) return null;
  if (!context) {
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function blip(ctx: AudioContext, frequency: number, start: number, duration: number, gain: number, type: OscillatorType) {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export const sound = {
  unlock(): void {
    audio();
  },
  tick(pitch = 1): void {
    const ctx = audio();
    if (ctx) blip(ctx, 1400 * pitch, ctx.currentTime, 0.035, 0.05, 'square');
  },
  land(big: boolean): void {
    const ctx = audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((note, index) => blip(ctx, note, now + index * 0.09, 0.32, 0.12, 'triangle'));
  },
  /** Short blip that climbs with the combo (0…1). */
  tap(combo: number): void {
    const ctx = audio();
    if (ctx) blip(ctx, 620 + 420 * Math.min(1, Math.max(0, combo)), ctx.currentTime, 0.06, 0.06, 'triangle');
  },
  collect(): void {
    const ctx = audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    blip(ctx, 880, now, 0.12, 0.08, 'sine');
    blip(ctx, 1318.5, now + 0.06, 0.18, 0.07, 'sine');
  },
};
