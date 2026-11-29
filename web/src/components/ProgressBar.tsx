import type { Ref } from 'react';

interface ProgressBarProps {
  value: number;
  tone?: 'blue' | 'purple' | 'green' | 'amber';
  label: string;
  fillRef?: Ref<HTMLSpanElement>;
}

export function ProgressBar({ value, tone = 'blue', label, fillRef }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 1000) / 10;
  return (
    <div
      className={`progress tone-${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span ref={fillRef} className="progress-fill" style={{ transform: `scaleX(${percent / 100})` }} />
    </div>
  );
}
