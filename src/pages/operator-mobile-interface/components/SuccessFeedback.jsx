import React, { useEffect } from 'react';
import Icon from 'components/AppIcon';

export default function SuccessFeedback({ message, type, onDismiss }) {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(onDismiss, 3000);
      return () => clearTimeout(timer);
    }
  }, [message, onDismiss]);

  if (!message) return null;

  const config = {
    success: { bg: 'bg-green-500', icon: 'CheckCircle', text: 'text-white' },
    error: { bg: 'bg-red-500', icon: 'XCircle', text: 'text-white' },
    warning: { bg: 'bg-amber-500', icon: 'AlertTriangle', text: 'text-white' },
    info: { bg: 'bg-[var(--color-primary)]', icon: 'Info', text: 'text-white' },
  }?.[type || 'success'];

  return (
    <div
      className={`fixed top-20 left-1/2 -translate-x-1/2 z-[350] ${config?.bg} ${config?.text} rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-3 max-w-xs w-[90vw] animate-bounce`}
      role="alert"
      aria-live="assertive"
    >
      <Icon name={config?.icon} size={22} color="white" strokeWidth={2.5} className="flex-shrink-0" />
      <p className="font-caption text-sm font-medium">{message}</p>
      <button
        onClick={onDismiss}
        className="ml-auto w-6 h-6 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 flex-shrink-0"
      >
        <Icon name="X" size={12} color="white" strokeWidth={2.5} />
      </button>
    </div>
  );
}