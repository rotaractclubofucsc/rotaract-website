


import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

interface CounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  minDigits?: number;
  startDelay?: number;
  trigger?: boolean;
}

export function Counter({
  value,
  prefix = '',
  suffix = '',
  duration = 1400,
  minDigits = 0,
  startDelay = 0,
  trigger
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const ownInView = useInView(ref, { once: true, margin: '-40px' });
  const inView = trigger ?? ownInView;
  const formatValue = (num: number) =>
    minDigits ? String(num).padStart(minDigits, '0') : num.toLocaleString();
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const timeoutId = window.setTimeout(() => {
      const startTime = performance.now();
      const step = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(eased * value));
        if (progress < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };
      rafId = window.requestAnimationFrame(step);
    }, startDelay);

    return () => {
      window.clearTimeout(timeoutId);
      window.cancelAnimationFrame(rafId);
    };
  }, [inView, value, duration, startDelay]);

  return (
    <span ref={ref} className="inline-flex items-baseline tabular-nums" aria-label={`${prefix}${value}${suffix}`}>
      {prefix && <span aria-hidden="true">{prefix}</span>}
      <span>{formatValue(displayValue)}</span>
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}