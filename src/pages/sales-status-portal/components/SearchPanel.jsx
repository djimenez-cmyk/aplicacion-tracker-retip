import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import Input from 'components/ui/Input';
import { supabase } from '../../../lib/supabase';

const statusOptions = [
  { value: '', label: 'Todos los estados' },
  { value: 'en_proceso', label: 'En Proceso' },
  { value: 'terminado', label: 'Terminado' },
  { value: 'retrasado', label: 'Retrasado' },
  { value: 'listo_entrega', label: 'Listo para Entrega' },
  { value: 'cancelado', label: 'Cancelado' },
];

const priorityOptions = [
  { value: '', label: 'Todas las prioridades' },
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

export default function SearchPanel({ onSearch, onClear, loading }) {
  const [filters, setFilters] = useState({
    clienteId: '',
    documentoId: '',
    numeroParte: '',
    loteId: '',
    estado: '',
    prioridad: '',
    fechaDesde: '',
    fechaHasta: '',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [clientes, setClientes] = useState([]);

  useEffect(() => {
    supabase?.from('cat_clientes')?.select('id, nombre')?.eq('estado', true)?.order('nombre')?.then(({ data }) => setClientes(data || []));
  }, []);

  const handleChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleSearch = () => {
    onSearch(filters);
  };

  const handleClear = () => {
    const cleared = { clienteId: '', documentoId: '', numeroParte: '', loteId: '', estado: '', prioridad: '', fechaDesde: '', fechaHasta: '' };
    setFilters(cleared);
    onClear();
  };

  const activeFilterCount = Object.values(filters)?.filter(v => v !== '')?.length;

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-sm p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Icon name="Search" size={20} color="var(--color-primary)" strokeWidth={2} />
          <h2 className="font-heading font-semibold text-base md:text-lg text-[var(--color-text-primary)]">
            Consulta de Estatus
          </h2>
          {activeFilterCount > 0 && (
            <span className="bg-[var(--color-primary)] text-white text-xs font-caption px-2 py-0.5 rounded-full">
              {activeFilterCount} filtro{activeFilterCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-1.5 text-sm font-caption text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
          style={{ minHeight: '44px', minWidth: '44px' }}
        >
          <Icon name={showAdvanced ? 'ChevronUp' : 'SlidersHorizontal'} size={16} color="currentColor" strokeWidth={2} />
          <span className="hidden sm:block">{showAdvanced ? 'Ocultar filtros' : 'Filtros avanzados'}</span>
        </button>
      </div>

      {/* Primary Search Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
        <div>
          <label className="block font-caption text-xs text-[var(--color-text-secondary)] mb-1">Cliente</label>
          <select
            value={filters?.clienteId}
            onChange={e => handleChange('clienteId', e?.target?.value)}
            className="w-full h-11 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-caption text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
          >
            <option value="">Todos los clientes</option>
            {clientes?.map(c => (
              <option key={c?.id} value={c?.id}>{c?.nombre}</option>
            ))}
          </select>
        </div>
        <Input
          label="ID Documento (ODC)"
          type="text"
          placeholder="Ej: ODC-2026-0142"
          value={filters?.documentoId}
          onChange={e => handleChange('documentoId', e?.target?.value)}
        />
        <Input
          label="Número de Parte"
          type="text"
          placeholder="Ej: HTA-4520-R"
          value={filters?.numeroParte}
          onChange={e => handleChange('numeroParte', e?.target?.value)}
        />
        <Input
          label="ID de Lote"
          type="text"
          placeholder="Ej: LT-2026-0891"
          value={filters?.loteId}
          onChange={e => handleChange('loteId', e?.target?.value)}
        />
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3 pt-3 border-t border-[var(--color-border)]">
          <div>
            <label className="block font-caption text-xs text-[var(--color-text-secondary)] mb-1">Estado</label>
            <select
              value={filters?.estado}
              onChange={e => handleChange('estado', e?.target?.value)}
              className="w-full h-11 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-caption text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {statusOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-caption text-xs text-[var(--color-text-secondary)] mb-1">Prioridad</label>
            <select
              value={filters?.prioridad}
              onChange={e => handleChange('prioridad', e?.target?.value)}
              className="w-full h-11 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-caption text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {priorityOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
          <Input
            label="Fecha Recepción Desde"
            type="date"
            value={filters?.fechaDesde}
            onChange={e => handleChange('fechaDesde', e?.target?.value)}
          />
          <Input
            label="Fecha Recepción Hasta"
            type="date"
            value={filters?.fechaHasta}
            onChange={e => handleChange('fechaHasta', e?.target?.value)}
          />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <Button
          variant="default"
          iconName="Search"
          iconPosition="left"
          onClick={handleSearch}
          loading={loading}
          className="sm:w-auto"
        >
          Buscar
        </Button>
        {activeFilterCount > 0 && (
          <Button
            variant="outline"
            iconName="X"
            iconPosition="left"
            onClick={handleClear}
            className="sm:w-auto"
          >
            Limpiar filtros
          </Button>
        )}
      </div>
    </div>
  );
}