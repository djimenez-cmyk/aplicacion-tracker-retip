import React from 'react';
import Icon from 'components/AppIcon';

const kpiConfig = [
  { label: 'Documentos Activos', icon: 'FileText', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', key: 'activos' },
  { label: 'Lotes en Proceso', icon: 'Layers', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', key: 'enProceso' },
  { label: 'Retrasados', icon: 'AlertTriangle', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', key: 'retrasados' },
  { label: 'Listos para Entrega', icon: 'PackageCheck', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', key: 'listos' },
];

export default function SummaryKPIs({ orders = [], loading = false }) {
  const kpis = {
    activos: orders?.filter(o => o?.estado !== 'cancelado')?.length ?? 0,
    enProceso: orders?.reduce((sum, o) => sum + (o?.lotes?.filter(l => l?.estado === 'en_proceso')?.length ?? 0), 0),
    retrasados: orders?.filter(o => o?.estado === 'retrasado')?.length ?? 0,
    listos: orders?.filter(o => o?.estado === 'listo_entrega')?.length ?? 0,
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {kpiConfig?.map((kpi) => (
        <div
          key={kpi?.label}
          className={`bg-[var(--color-card)] border ${kpi?.border} rounded-lg p-3 md:p-4 flex items-center gap-3 shadow-sm`}
        >
          <div className={`w-10 h-10 md:w-12 md:h-12 rounded-lg ${kpi?.bg} flex items-center justify-center flex-shrink-0`}>
            <Icon name={kpi?.icon} size={20} color="currentColor" strokeWidth={2} className={kpi?.color} />
          </div>
          <div className="min-w-0">
            {loading ? (
              <div className="h-7 w-10 bg-gray-200 rounded animate-pulse mb-1" />
            ) : (
              <div className={`font-data text-xl md:text-2xl font-bold ${kpi?.color}`}>{kpis?.[kpi?.key]}</div>
            )}
            <div className="font-caption text-xs text-[var(--color-text-secondary)] leading-tight line-clamp-2">{kpi?.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}