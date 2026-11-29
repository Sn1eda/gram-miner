import { useEffect, useLayoutEffect, useRef } from 'react';

export function useFrame(callback: (now: number) => void, active = true): void {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });

  useEffect(() => {
    if (!active) return undefined;
    let frame = requestAnimationFrame(function loop(now) {
      latest.current(now);
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
}
