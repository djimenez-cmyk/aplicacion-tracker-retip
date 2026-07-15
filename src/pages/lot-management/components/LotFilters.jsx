//import React from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import React, { useEffect, useState } from 'react';
import { supabase } from 'lib/supabase';




const statusOptions = [
  { value: '', label: 'Todos los estados' },
  { value: 'en_proceso', label: 'En Proceso' },
  //{ value: 'terminado', label: 'Terminado' },
  { value: 'en_espera', label: 'En Espera' },
  //{ value: 'rechazado', label: 'Rechazado' },
];

const locationOptions = [
  { value: '', label: 'Todas las ubicaciones' },
  { value: 'afilado', label: 'Afilado' },
  { value: 'inspeccion', label: 'Inspección' },
  { value: 'recubrimiento', label: 'Recubrimiento' },
  { value: 'inspeccion_final', label: 'Inspección Final' },
  { value: 'almacen', label: 'Almacén' },
  { value: 'maquila', label: 'Maquila Externa' },
];

const priorityOptions = [
  { value: '', label: 'Todas las prioridades' },
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

const lastProcessOptions = [
  { value: '', label: 'Todos' },
  { value: 'activo', label: 'Activo' },
  { value: 'abierto', label: 'Abierto' },
];

export default function LotFilters({ filters, onFilterChange, resultCount, totalCount, onClearFilters }) {
  const hasActiveFilters = filters?.status || filters?.location || filters?.priority || filters?.search || filters?.dateFrom || filters?.dateTo || filters?.lastProcess;

  const [clientOptions, setClientOptions] = useState([]);

  useEffect(() => {
    const fetchClients = async () => {
      const { data, error } = await supabase?.from('cat_clientes')?.select('id, nombre')?.order('nombre', { ascending: true });

      if (!error && data) {
        setClientOptions(data);
      }
    };

    fetchClients();
  }, []);

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-5 mb-4">
      <div className="flex flex-col gap-4">
        {/* Search + Clear */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex-1 w-full sm:max-w-xs">
            <div className="relative">
              <Icon name="Search" size={16} color="var(--color-muted-foreground)" className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por lote, parte, cliente..."
                value={filters?.search}
                onChange={e => onFilterChange('search', e?.target?.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-caption text-[var(--color-muted-foreground)] whitespace-nowrap">
              {resultCount} de {totalCount} lotes
            </span>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={onClearFilters} iconName="X" iconPosition="left" iconSize={14}>
                Limpiar
              </Button>
            )}
          </div>
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Cliente</label>
            <select
              value={filters?.client}
              onChange={e => onFilterChange('client', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              <option value="">Todos los clientes</option>
              {clientOptions?.map(client => (
                <option key={client?.id} value={client?.id}>
                  {client?.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Estado</label>
            <select
              value={filters?.status}
              onChange={e => onFilterChange('status', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {statusOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
          {/*
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Ubicación</label>
            <select
              value={filters?.location}
              onChange={e => onFilterChange('location', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {locationOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
          */}
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Prioridad</label>
            <select
              value={filters?.priority}
              onChange={e => onFilterChange('priority', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {priorityOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Desde</label>
            <input
              type="date"
              value={filters?.dateFrom}
              onChange={e => onFilterChange('dateFrom', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            />
          </div>
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Hasta</label>
            <input
              type="date"
              value={filters?.dateTo}
              onChange={e => onFilterChange('dateTo', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            />
          </div>
          <div>
            <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Último Proceso</label>
            <select
              value={filters?.lastProcess}
              onChange={e => onFilterChange('lastProcess', e?.target?.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            >
              {lastProcessOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}