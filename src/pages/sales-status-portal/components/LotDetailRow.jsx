import React from 'react';
import Icon from 'components/AppIcon';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';

const PROCESS_ICONS = {
  'Afilado': 'Scissors',
  'Inspección': 'ShieldCheck',
  'Recubrimiento': 'Layers',
  'Inspección Final': 'CheckSquare',
  'Maquila': 'Settings',
};

export default function LotDetailRow({ lot }) {
  const isDelayed = lot?.estado === 'retrasado';

  return (
    <tr className={`border-b border-[var(--color-border)] hover:bg-[var(--color-muted)] transition-colors ${isDelayed ? 'bg-red-50' : 'bg-[var(--color-background)]'}`}>
      <td className="px-3 md:px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-1 h-8 rounded-full bg-[var(--color-border)] flex-shrink-0" />
          <div>
            <div className="font-data text-xs text-[var(--color-text-primary)] font-medium">{lot?.idLote}</div>
            <div className="font-caption text-xs text-[var(--color-text-secondary)]">{lot?.numeroParte}</div>
          </div>
        </div>
      </td>
      <td className="px-3 md:px-4 py-3 hidden sm:table-cell">
        <div className="flex items-center gap-1.5">
          <Icon name={PROCESS_ICONS?.[lot?.procesoActual] || 'Cog'} size={14} color="var(--color-text-secondary)" strokeWidth={2} />
          <span className="font-caption text-xs text-[var(--color-text-primary)]">{lot?.procesoActual}</span>
        </div>
        <div className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">{lot?.ubicacion}</div>
      </td>
      <td className="px-3 md:px-4 py-3">
        <div className="flex items-center gap-1">
          <span className="font-data text-xs text-[var(--color-text-primary)]">{lot?.piezasBuenas}</span>
          <span className="font-caption text-xs text-[var(--color-text-secondary)]">/</span>
          <span className="font-data text-xs text-[var(--color-text-secondary)]">{lot?.cantidad}</span>
        </div>
        {lot?.piezasScrap > 0 && (
          <div className="flex items-center gap-1 mt-0.5">
            <Icon name="Trash2" size={10} color="var(--color-error)" strokeWidth={2} />
            <span className="font-caption text-xs text-red-600">{lot?.piezasScrap} scrap</span>
          </div>
        )}
      </td>
      {/*
      <td className="px-3 md:px-4 py-3 hidden md:table-cell">
        <div className="w-24 lg:w-32">
          <ProgressBar percent={lot?.avance} />
        </div>
      </td>
      */}
      <td className="px-3 md:px-4 py-3">
        <StatusBadge status={lot?.estado} size="sm" />
      </td>
      <td className="px-3 md:px-4 py-3 hidden lg:table-cell">
        <div className={`font-caption text-xs ${isDelayed ? 'text-red-600 font-medium' : 'text-[var(--color-text-secondary)]'}`}>
          {isDelayed && <Icon name="AlertTriangle" size={12} color="currentColor" strokeWidth={2} className="inline mr-1" />}
          {lot?.fechaEstimada}
        </div>
      </td>
    </tr>
  );
}