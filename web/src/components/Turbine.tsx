import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { useLatest } from '../hooks/useLatest';
import { useI18n } from '../i18n';
import { haptic } from '../lib/telegram';
import { TurbineEngine } from './turbine-engine';

export interface TurbineHandle {
  burst(): void;
  /** Rising reward label at a point local to the turbine (its centre by default). */
  float(text: string, x?: number, y?: number): void;
  shake(): void;
  /** Feedback for a press that cannot tap (no energy, full storage). */
  deny(): void;
}

interface TurbineProps {
  mining: boolean;
  power: number;
  /** Dims the turbine and stops presses from spinning it; presses still reach `onPress`. */
  drained?: boolean;
  /** Grey and still until mining is unlocked; presses still reach `onPress`. */
  locked?: boolean;
  onPress?: (x: number, y: number) => void;
  children?: ReactNode;
  ref?: Ref<TurbineHandle>;
}

function restartClass(element: HTMLElement | null, className: string, duration = 900): void {
  if (!element) return;
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  setTimeout(() => element.classList.remove(className), duration);
}

export function Turbine({ mining, power, drained = false, locked = false, onPress, children, ref }: TurbineProps) {
  const { t } = useI18n();
  const press = useLatest(onPress);
  const pressLayer = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const orb = useRef<HTMLDivElement>(null);
  const rotor = useRef<SVGSVGElement>(null);
  const blades = useRef<SVGGElement>(null);
  const trailA = useRef<SVGGElement>(null);
  const trailB = useRef<SVGGElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const engine = useRef<TurbineEngine | null>(null);

  useEffect(() => {
    if (!wrap.current || !orb.current || !rotor.current || !blades.current || !trailA.current || !trailB.current || !fx.current) {
      return undefined;
    }
    const instance = new TurbineEngine(
      {
        wrap: wrap.current,
        orb: orb.current,
        rotor: rotor.current,
        blades: blades.current,
        trails: [trailA.current, trailB.current],
        fx: fx.current,
      },
      {
        onImpulse: (level) => (level > 0.7 ? haptic.soft() : haptic.tap()),
        onPress: (x, y) => press.current?.(x, y),
      },
    );
    engine.current = instance;
    return () => {
      instance.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setMining(mining, power);
  }, [mining, power]);

  useEffect(() => {
    engine.current?.setPressable(!drained && !locked);
    engine.current?.setFrozen(locked);
  }, [drained, locked]);

  useImperativeHandle(ref, () => ({
    burst() {
      engine.current?.impulse();
      restartClass(wrap.current, 'is-burst');
    },
    float(text, x, y) {
      engine.current?.float(text, x, y);
    },
    shake() {
      restartClass(pressLayer.current, 'is-shake', 220);
    },
    deny() {
      haptic.warning();
      restartClass(wrap.current, 'is-denied', 450);
    },
  }));

  return (
    <div className={['miner-wrap', drained && 'is-drained', locked && 'is-locked'].filter(Boolean).join(' ')} ref={wrap}>
      <div className="boost-glow" aria-hidden="true" />
      <div className="orb" ref={orb} role="button" tabIndex={0} aria-label={t('home.turbine')}>
        <div className="orb-press" ref={pressLayer}>
          <svg ref={rotor} id="turbine" viewBox="0 0 300 300" aria-hidden="true">
            <defs>
              <radialGradient id="g">
                <stop stopColor="#e8baff" />
                <stop offset=".55" stopColor="#9c36ff" />
                <stop offset="1" stopColor="#3b1268" />
              </radialGradient>
              <linearGradient id="blade" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#e9c5ff" />
                <stop offset=".35" stopColor="#a84bff" />
                <stop offset=".8" stopColor="#55118f" />
                <stop offset="1" stopColor="#d9a3ff" />
              </linearGradient>
            </defs>
            <circle cx="150" cy="150" r="145" fill="#351052" stroke="#b96aff" strokeWidth="4" />
            <circle cx="150" cy="150" r="130" fill="url(#g)" stroke="#d6a0ff" strokeWidth="3" />
            <g transform="translate(150 150)">
              <g ref={trailA} className="trail" opacity="0" />
              <g ref={trailB} className="trail" opacity="0" />
              <g ref={blades} />
              <circle r="45" fill="#6621a5" stroke="#e4b8ff" strokeWidth="4" />
              <circle r="34" fill="url(#g)" stroke="#c887ff" strokeWidth="2" />
            </g>
          </svg>
        </div>
      </div>
      <div className="fx" ref={fx} aria-hidden="true" />
      {children}
    </div>
  );
}
