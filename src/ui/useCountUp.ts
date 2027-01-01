import { useEffect, useRef, useState } from 'react';

const prefersMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches === true;

/**
 * Animates a displayed number from its previous value to `target` (ease-out).
 * Renders `target` straight away when the user prefers reduced motion.
 */
export function useCountUp(target: number, durationMs = 900): number {
  const [shown, setShown] = useState(() => (prefersMotion() ? 0 : target));
  const from = useRef(shown);

  useEffect(() => {
    if (!prefersMotion()) {
      setShown(target);
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = origin + (target - origin) * eased;
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return shown;
}
