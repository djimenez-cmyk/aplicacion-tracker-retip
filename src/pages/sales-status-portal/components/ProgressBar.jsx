import React from 'react';

export default function ProgressBar({ percent, showLabel = true, colorClass }) {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  
  const getColor = () => {
    if (colorClass) return colorClass;
    if (clampedPercent >= 100) return 'bg-emerald-500';
    if (clampedPercent >= 70) return 'bg-blue-500';
    if (clampedPercent >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="flex items-center gap-2 w-full min-w-0">
      <div className="flex-1 h-2 bg-[var(--color-muted)] rounded-full overflow-hidden min-w-0">
        <div
          className={`h-full rounded-full transition-all duration-500 ${getColor()}`}
          style={{ width: `${clampedPercent}%` }}
          role="progressbar"
          aria-valuenow={clampedPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      {/*showLabel && (
        <span className="font-data text-xs text-[var(--color-text-secondary)] whitespace-nowrap w-9 text-right flex-shrink-0">
          {clampedPercent}%
        </span>
      )*/}
    </div>
  );
}