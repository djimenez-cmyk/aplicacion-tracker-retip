import React from 'react';

const STATUS_CONFIG = {
  en_proceso: { label: 'En Proceso', bg: 'bg-blue-200', text: 'text-blue-900', dot: 'bg-blue-600' },
  terminado: { label: 'Terminado', bg: 'bg-emerald-200', text: 'text-emerald-900', dot: 'bg-emerald-600' },
  en_espera: { label: 'En Espera', bg: 'bg-amber-200', text: 'text-amber-900', dot: 'bg-amber-600' },
  rechazado: { label: 'Rechazado', bg: 'bg-red-200', text: 'text-red-900', dot: 'bg-red-600' },
};

const PRIORITY_CONFIG = {
  alta: { label: 'Alta', bg: 'bg-red-200', text: 'text-red-800' },
  media: { label: 'Media', bg: 'bg-amber-200', text: 'text-amber-800' },
  baja: { label: 'Baja', bg: 'bg-slate-200', text: 'text-slate-700' },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG?.[status] || STATUS_CONFIG?.en_espera;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-caption font-semibold ${cfg?.bg} ${cfg?.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg?.dot}`} />
      {cfg?.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  if (!priority) return null;
  const cfg = PRIORITY_CONFIG?.[priority] || PRIORITY_CONFIG?.baja;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-caption font-semibold ${cfg?.bg} ${cfg?.text}`}>
      {cfg?.label}
    </span>
  );
}