import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Input from 'components/ui/Input';

const PENDING_LOTS = [
  { id_lote: 'LT-2024-0891', numero_parte: 'BRO-14-5F', cliente: 'Herramientas Monterrey S.A.', cantidad: 50, proceso_actual: 'Inspección Final', herramienta: 'Broca HSS 14mm', estado: 'inspeccion', prioridad: 'alta' },
  { id_lote: 'LT-2024-0892', numero_parte: 'FRS-10-3A', cliente: 'Maquinados Precisión CDMX', cantidad: 80, proceso_actual: 'Inspección de Calidad', herramienta: 'Fresa Carburo 10mm', estado: 'inspeccion', prioridad: 'normal' },
  { id_lote: 'LT-2024-0893', numero_parte: 'DRL-20-8C', cliente: 'Industrias Bajío', cantidad: 120, proceso_actual: 'Inspección Post-Recubrimiento', herramienta: 'Broca Carburo 20mm', estado: 'inspeccion', prioridad: 'alta' },
  { id_lote: 'LT-2024-0894', numero_parte: 'END-08-2B', cliente: 'Herramientas Monterrey S.A.', cantidad: 35, proceso_actual: 'Inspección de Calidad', herramienta: 'End Mill 8mm', estado: 'inspeccion', prioridad: 'normal' },
];

export default function LotSelector({ selectedLot, onSelect }) {
  const [search, setSearch] = useState('');

  const filtered = PENDING_LOTS?.filter((l) =>
    l?.id_lote?.toLowerCase()?.includes(search?.toLowerCase()) ||
    l?.numero_parte?.toLowerCase()?.includes(search?.toLowerCase()) ||
    l?.cliente?.toLowerCase()?.includes(search?.toLowerCase())
  );

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">
          Lotes Pendientes de Inspección
        </h3>
        <span className="font-caption text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-medium">
          {PENDING_LOTS?.length} pendientes
        </span>
      </div>
      <div className="mb-3">
        <Input
          type="search"
          placeholder="Buscar por lote, parte o cliente..."
          value={search}
          onChange={(e) => setSearch(e?.target?.value)}
        />
      </div>
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {filtered?.map((lot) => (
          <button
            key={lot?.id_lote}
            onClick={() => onSelect(lot)}
            className={`w-full flex items-start gap-3 p-3 rounded-[var(--radius-sm)] border-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] ${
              selectedLot?.id_lote === lot?.id_lote
                ? 'border-[var(--color-primary)] bg-blue-50'
                : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-muted)]'
            }`}
            style={{ minHeight: '60px' }}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-data text-sm font-medium text-[var(--color-text-primary)]">{lot?.id_lote}</span>
                {lot?.prioridad === 'alta' && (
                  <span className="px-1.5 py-0.5 bg-red-100 text-red-600 rounded font-caption text-xs font-medium">ALTA</span>
                )}
              </div>
              <p className="font-caption text-xs text-[var(--color-text-secondary)] truncate">{lot?.numero_parte} · {lot?.cliente}</p>
              <p className="font-caption text-xs text-[var(--color-text-secondary)]">{lot?.proceso_actual} · {lot?.cantidad} pzs</p>
            </div>
            {selectedLot?.id_lote === lot?.id_lote && (
              <Icon name="CheckCircle2" size={18} color="var(--color-primary)" strokeWidth={2} className="flex-shrink-0 mt-0.5" />
            )}
          </button>
        ))}
        {filtered?.length === 0 && (
          <div className="text-center py-8 text-[var(--color-text-secondary)]">
            <Icon name="SearchX" size={32} color="currentColor" strokeWidth={1.5} className="mx-auto mb-2 opacity-40" />
            <p className="font-caption text-sm">No se encontraron lotes</p>
          </div>
        )}
      </div>
    </div>
  );
}