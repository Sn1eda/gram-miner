import { useLayoutEffect, useRef } from 'react';
import { formatGramAmount } from '../lib/money';
import { reducedMotion } from '../lib/motion';
import { GramCoin } from './GramAmount';

interface AnimatedGramProps {
  ng: bigint;
  duration?: number;
  coin?: boolean;
}

const PRECISION = 1000n;

/** GRAM amount that counts towards its new value, followed by the coin mark. */
export function AnimatedGram({ ng, duration = 700, coin = true }: AnimatedGramProps) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef<bigint | null>(null);

  useLayoutEffect(() => {
    const element = node.current;
    if (!element) return undefined;
    const from = shown.current ?? ng;
    const to = ng;
    const write = (value: bigint) => {
      shown.current = value;
      element.textContent = formatGramAmount(value);
    };
    if (reducedMotion || from === to) {
      write(to);
      return undefined;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = BigInt(Math.round((1 - (1 - progress) ** 3) * Number(PRECISION)));
      write(from + ((to - from) * eased) / PRECISION);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [ng, duration]);

  return (
    <span className="gram-amount">
      <span ref={node} className="num" />
      {coin && <GramCoin />}
    </span>
  );
}
