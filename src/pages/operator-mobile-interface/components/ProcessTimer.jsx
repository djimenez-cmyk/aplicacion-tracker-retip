import React, { useState, useEffect, useRef } from 'react';
import Icon from 'components/AppIcon';

export default function ProcessTimer({ isActive, startTime, estimatedMinutes }) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isActive && startTime) {
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else {
      clearInterval(intervalRef?.current);
      if (!isActive) setElapsed(0);
    }
    return () => clearInterval(intervalRef?.current);
  }, [isActive, startTime]);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${String(h)?.padStart(2, '0')}:${String(m)?.padStart(2, '0')}:${String(s)?.padStart(2, '0')}`;
    return `${String(m)?.padStart(2, '0')}:${String(s)?.padStart(2, '0')}`;
  };

  const estimatedSeconds = (estimatedMinutes || 60) * 60;
  const progress = isActive ? Math.min((elapsed / estimatedSeconds) * 100, 100) : 0;
  const isOvertime = elapsed > estimatedSeconds && isActive;

  if (!isActive) return null;

  return (
    <div className={`rounded-2xl border-2 p-4 md:p-5 ${isOvertime ? 'border-red-400 bg-red-50' : 'border-green-400 bg-green-50'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full animate-pulse ${isOvertime ? 'bg-red-500' : 'bg-green-500'}`} />
          <span className={`font-caption text-sm font-medium ${isOvertime ? 'text-red-700' : 'text-green-700'}`}>
            {isOvertime ? 'Tiempo Excedido' : 'Proceso Activo'}
          </span>
        </div>
        <Icon name="Timer" size={20} color={isOvertime ? '#dc2626' : '#059669'} strokeWidth={2} />
      </div>

      {/* Timer display */}
      <div className="text-center mb-3">
        <p className={`font-data text-4xl md:text-5xl font-medium tracking-wider ${isOvertime ? 'text-red-600' : 'text-green-700'}`}>
          {formatTime(elapsed)}
        </p>
        <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-1">
          Estimado: {formatTime(estimatedSeconds)}
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-white/60 rounded-full h-2.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${isOvertime ? 'bg-red-500' : 'bg-green-500'}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="font-caption text-xs text-[var(--color-text-secondary)]">0%</span>
        <span className={`font-caption text-xs font-medium ${isOvertime ? 'text-red-600' : 'text-green-600'}`}>
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  );
}