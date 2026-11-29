import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startVal = displayValue;
    const targetVal = value;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / durationMs, 1);
      // ease-out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * easeProgress;
      setDisplayValue(current);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setDisplayValue(targetVal);
      }
    };

    window.requestAnimationFrame(step);
  }, [value, durationMs]);

  return (
    <span className={`font-mono tracking-tight font-extrabold ${className}`}>
      {prefix}
      {formatCurrency(Math.abs(displayValue))}
    </span>
  );
};
