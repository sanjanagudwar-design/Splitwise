import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../lib/formatters';

interface CountUpProps {
  value: number; // in rupees
  durationMs?: number;
  className?: string;
  prefix?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  value,
  durationMs = 800,
  className = '',
  prefix = '',
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let rafId: number | null = null;
    const startVal = currentRef.current;
    const targetVal = value;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / durationMs, 1);
      // ease-out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * easeProgress;
      currentRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = targetVal;
        setDisplayValue(targetVal);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [value, durationMs]);

  return (
    <span className={`font-mono tracking-tight font-extrabold ${className}`}>
      {prefix}
      {formatCurrency(Math.abs(displayValue))}
    </span>
  );
};
