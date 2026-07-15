import React from 'react';


const STATUS_CONFIG = {
  en_proceso: { label: 'En Proceso', icon: 'Loader2', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  en_progreso: { label: 'En Progreso', icon: 'Loader2', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  terminado: { label: 'Terminado', icon: 'CheckCircle2', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  completado: { label: 'Completado', icon: 'CheckCircle2', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  retrasado: { label: 'Retrasado', icon: 'AlertTriangle', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
  inspeccion: { label: 'En Inspección', icon: 'ShieldCheck', bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500' },
  listo_entrega: { label: 'Listo para Entrega', icon: 'PackageCheck', bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  pendiente: { label: 'Pendiente', icon: 'Clock', bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
  scrap: { label: 'Scrap', icon: 'Trash2', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
};

export default function StatusBadge({ status, size = 'default' }) {
  const config = STATUS_CONFIG?.[status] || STATUS_CONFIG?.['pendiente'];
  const isSmall = size === 'sm';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full font-caption font-medium ${config?.bg} ${config?.text} ${isSmall ? 'text-xs' : 'text-xs md:text-sm'}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config?.dot}`} />
      {config?.label}
    </span>
  );
}