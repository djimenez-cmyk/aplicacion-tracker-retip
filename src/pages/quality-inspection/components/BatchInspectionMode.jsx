import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';

const BATCH_LOTS = [
  { id_lote: 'LT-2024-0895', numero_parte: 'BRO-14-5F', cantidad: 50, selected: false },
  { id_lote: 'LT-2024-0896', numero_parte: 'BRO-14-5F', cantidad: 50, selected: false },
  { id_lote: 'LT-2024-0897', numero_parte: 'BRO-14-5F', cantidad: 50, selected: false },
];

export default function BatchInspectionMode({ onApplyBatch }) {
  const [lots, setLots] = useState(BATCH_LOTS);
  const [batchResult, setBatchResult] = useState('');
  const [applied, setApplied] = useState(false);

  const toggleLot = (id) => {
    setLots((prev) => prev?.map((l) => l?.id_lote === id ? { ...l, selected: !l?.selected } : l));
  };

  const selectedCount = lots?.filter((l) => l?.selected)?.length;

  const handleApply = () => {
    if (!batchResult || selectedCount === 0) return;
    setApplied(true);
    if (onApplyBatch) onApplyBatch({ lots: lots?.filter((l) => l?.selected), resultado: batchResult });
    setTimeout(() => setApplied(false), 3000);
  };

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Icon name="Layers" size={18} color="var(--color-primary)" strokeWidth={2} />
        <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">
          Inspección por Lote
        </h3>
        <span className="ml-auto font-caption text-xs text-[var(--color-text-secondary)] bg-[var(--color-muted)] px-2 py-1 rounded-full">
          Mismo número de parte
        </span>
      </div>
      <div className="space-y-2 mb-4">
        {lots?.map((lot) => (
          <label
            key={lot?.id_lote}
            className={`flex items-center gap-3 p-3 rounded-[var(--radius-sm)] border cursor-pointer transition-all duration-200 ${
              lot?.selected ? 'border-[var(--color-primary)] bg-blue-50' : 'border-[var(--color-border)] hover:bg-[var(--color-muted)]'
            }`}
            style={{ minHeight: '48px' }}
          >
            <input
              type="checkbox"
              checked={lot?.selected}
              onChange={() => toggleLot(lot?.id_lote)}
              className="w-4 h-4 accent-[var(--color-primary)]"
            />
            <div className="flex-1 min-w-0">
              <span className="font-data text-sm font-medium text-[var(--color-text-primary)]">{lot?.id_lote}</span>
              <span className="font-caption text-xs text-[var(--color-text-secondary)] ml-2">{lot?.numero_parte} · {lot?.cantidad} pzs</span>
            </div>
          </label>
        ))}
      </div>
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setBatchResult('aprobado')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-[var(--radius-sm)] border-2 font-caption text-sm font-medium transition-all duration-200 ${
            batchResult === 'aprobado' ? 'border-green-500 bg-green-50 text-green-700' : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-green-300'
          }`}
          style={{ minHeight: '44px' }}
        >
          <Icon name="CheckCircle2" size={16} color="currentColor" strokeWidth={2} />
          Aprobar Todos
        </button>
        <button
          onClick={() => setBatchResult('scrap')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-[var(--radius-sm)] border-2 font-caption text-sm font-medium transition-all duration-200 ${
            batchResult === 'scrap' ? 'border-red-500 bg-red-50 text-red-700' : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-red-300'
          }`}
          style={{ minHeight: '44px' }}
        >
          <Icon name="XCircle" size={16} color="currentColor" strokeWidth={2} />
          Scrap Todos
        </button>
      </div>
      {applied && (
        <div className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 rounded-md mb-3 font-caption text-sm">
          <Icon name="CheckCircle2" size={15} color="currentColor" strokeWidth={2} />
          Plantilla aplicada a {selectedCount} lote{selectedCount !== 1 ? 's' : ''}
        </div>
      )}
      <Button
        variant="outline"
        iconName="Copy"
        iconPosition="left"
        fullWidth
        disabled={selectedCount === 0 || !batchResult}
        onClick={handleApply}
      >
        Aplicar a {selectedCount} Lote{selectedCount !== 1 ? 's' : ''} Seleccionado{selectedCount !== 1 ? 's' : ''}
      </Button>
    </div>
  );
}