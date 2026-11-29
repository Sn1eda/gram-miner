import { useEffect, useMemo, useRef } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { reducedMotion } from '../../lib/motion';
import { formatMult } from '../../lib/money';
import { cellTone, decelerate, landingJitter, SPIN_MS, STOP_INDEX } from './strip';

const LEAD_CELLS = 2;

interface ReelProps {
  strip: readonly number[];
  spinning: boolean;
  landed: boolean;
  onTick: () => void;
  onLanded: () => void;
}

export function Reel({ strip, spinning, landed, onTick, onLanded }: ReelProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const callbacks = useLatest({ onTick, onLanded });
  const jitter = useMemo(() => (strip.length ? landingJitter() : 0), [strip]);

  useEffect(() => {
    const view = viewport.current;
    const rail = track.current;
    const first = rail?.children[0];
    const second = rail?.children[1];
    if (!view || !rail || !(first instanceof HTMLElement) || !(second instanceof HTMLElement)) return undefined;

    const cell = first.offsetWidth;
    const pitch = second.offsetLeft - first.offsetLeft;
    const center = view.clientWidth / 2 - cell / 2;
    const startX = center - LEAD_CELLS * pitch;
    const targetX = center - STOP_INDEX * pitch - jitter * cell;
    const place = (x: number) => {
      rail.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    };

    if (!spinning) {
      place(landed ? targetX : startX);
      return undefined;
    }
    if (reducedMotion) {
      place(targetX);
      callbacks.current.onLanded();
      return undefined;
    }

    let frame = 0;
    let lastIndex = LEAD_CELLS;
    const started = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / SPIN_MS);
      const x = startX + (targetX - startX) * decelerate(progress);
      place(x);
      const index = Math.round((center - x) / pitch);
      if (index !== lastIndex) {
        lastIndex = index;
        callbacks.current.onTick();
      }
      if (progress < 1) frame = requestAnimationFrame(step);
      else callbacks.current.onLanded();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [strip, jitter, spinning, landed, callbacks]);

  return (
    <div className={landed ? 'reel is-landed' : 'reel'} ref={viewport}>
      <div className="reel-track" ref={track}>
        {strip.map((multBp, index) => (
          <span key={index} className={`reel-cell tone-${cellTone(multBp)}`} data-stop={landed && index === STOP_INDEX ? '' : undefined}>
            {formatMult(multBp)}
          </span>
        ))}
      </div>
      <span className="reel-pointer" aria-hidden="true" />
    </div>
  );
}
