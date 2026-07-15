import React from 'react';
import Icon from 'components/AppIcon';

const statusColors = {
  'en_proceso': 'bg-blue-100 text-blue-800',
  'terminado': 'bg-green-100 text-green-800',
  'inspeccion': 'bg-amber-100 text-amber-800',
  'scrap': 'bg-red-100 text-red-800',
};

export default function LotInfoCard({ lot, processHistory }) {
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-heading font-bold text-lg md:text-xl text-[var(--color-text-primary)]">
            Lote #{lot?.id_lote}
          </h2>
          <p className="font-caption text-sm text-[var(--color-text-secondary)] mt-0.5">
            Proceso: {lot?.proceso_actual}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full font-caption text-xs font-medium ${statusColors?.[lot?.estado] || 'bg-gray-100 text-gray-700'}`}>
          {lot?.estado?.replace('_', ' ')?.toUpperCase()}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Número de Parte', value: lot?.numero_parte, icon: 'Hash' },
          { label: 'Cliente', value: lot?.cliente, icon: 'Building2' },
          { label: 'Herramienta', value: lot?.herramienta, icon: 'Wrench' },
          { label: 'Cantidad Total', value: `${lot?.cantidad} pzs`, icon: 'Package' },
        ]?.map((item) => (
          <div key={item?.label} className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
              <Icon name={item?.icon} size={13} color="currentColor" strokeWidth={2} />
              <span className="font-caption text-xs">{item?.label}</span>
            </div>
            <span className="font-data text-sm font-medium text-[var(--color-text-primary)] truncate">{item?.value}</span>
          </div>
        ))}
      </div>
      {processHistory && processHistory?.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
          <p className="font-caption text-xs font-medium text-[var(--color-text-secondary)] mb-2 uppercase tracking-wide">
            Historial de Proceso
          </p>
          <div className="flex flex-wrap gap-2">
            {processHistory?.map((step, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className={`flex items-center gap-1 px-2 py-1 rounded font-caption text-xs ${step?.completado ? 'bg-green-100 text-green-700' : 'bg-[var(--color-muted)] text-[var(--color-text-secondary)]'}`}>
                  {step?.completado && <Icon name="Check" size={11} color="currentColor" strokeWidth={2.5} />}
                  {step?.nombre}
                </span>
                {idx < processHistory?.length - 1 && (
                  <Icon name="ChevronRight" size={12} color="var(--color-text-secondary)" strokeWidth={2} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}