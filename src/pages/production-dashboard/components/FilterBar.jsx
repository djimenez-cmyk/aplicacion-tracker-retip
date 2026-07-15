import React from "react";
import Icon from "components/AppIcon";
import Button from "components/ui/Button";

const ESTADOS = ["Todos", "en_proceso", "terminado"];
const ESTADO_LABELS = { Todos: "Todos", en_proceso: "En Proceso", terminado: "Terminado" };

const inputClass = "w-full h-10 px-3 text-sm font-caption bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] text-[var(--color-text-primary)]";
const labelClass = "block font-caption text-xs font-medium text-[var(--color-text-secondary)] mb-1";

export default function FilterBar({ filters, onChange, onExport, lastRefresh, onRefresh, clientes = ["Todos"], procesos = ["Todos"] }) {
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-end gap-3">
        {/* Date Range */}
        <div className="flex items-end gap-2 flex-1 min-w-0">
          <div className="flex-1 min-w-0">
            <label className={labelClass}>Fecha Inicio</label>
            <input
              type="date"
              value={filters?.fechaInicio || ""}
              onChange={(e) => onChange({ ...filters, fechaInicio: e?.target?.value })}
              className={inputClass}
            />
          </div>
          <div className="flex-1 min-w-0">
            <label className={labelClass}>Fecha Fin</label>
            <input
              type="date"
              value={filters?.fechaFin || ""}
              onChange={(e) => onChange({ ...filters, fechaFin: e?.target?.value })}
              className={inputClass}
            />
          </div>
        </div>

        {/* Cliente Filter */}
        <div className="flex-1 min-w-0">
          <label className={labelClass}>Cliente</label>
          <select
            value={filters?.cliente}
            onChange={(e) => onChange({ ...filters, cliente: e?.target?.value })}
            className={inputClass}
          >
            {clientes?.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Proceso Filter */}
        <div className="flex-1 min-w-0">
          <label className={labelClass}>Proceso</label>
          <select
            value={filters?.proceso}
            onChange={(e) => onChange({ ...filters, proceso: e?.target?.value })}
            className={inputClass}
          >
            {procesos?.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* Estado Filter */}
        <div className="flex-1 min-w-0">
          <label className={labelClass}>Estado</label>
          <select
            value={filters?.estado}
            onChange={(e) => onChange({ ...filters, estado: e?.target?.value })}
            className={inputClass}
          >
            {ESTADOS?.map(e => <option key={e} value={e}>{ESTADO_LABELS?.[e]}</option>)}
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-end gap-2 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            iconName="RefreshCw"
            iconPosition="left"
            onClick={onRefresh}
            title={`Última actualización: ${lastRefresh}`}
          >
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
          {/*
          <Button
            variant="default"
            size="sm"
            iconName="Download"
            iconPosition="left"
            onClick={onExport}
          >
            <span className="hidden sm:inline">Exportar</span>
          </Button>
          */}
        </div>
      </div>
      {lastRefresh && (
        <p className="font-caption text-[10px] text-[var(--color-text-secondary)] mt-2 flex items-center gap-1">
          <Icon name="Clock" size={10} strokeWidth={2} />
          Última actualización: {lastRefresh} — Actualización automática cada 30 seg.
        </p>
      )}
    </div>
  );
}