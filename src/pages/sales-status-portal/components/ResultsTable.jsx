import React from 'react';
import Icon from 'components/AppIcon';
import OrderRow from './OrderRow';

export default function ResultsTable({ orders, loading, totalResults }) {
  if (loading) {
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-sm overflow-hidden">
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Icon name="Loader2" size={32} color="var(--color-primary)" strokeWidth={2} className="animate-spin" />
          <p className="font-caption text-sm text-[var(--color-text-secondary)]">Buscando pedidos...</p>
        </div>
      </div>
    );
  }

  if (orders?.length === 0) {
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-sm overflow-hidden">
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-16 h-16 rounded-full bg-[var(--color-muted)] flex items-center justify-center">
            <Icon name="SearchX" size={28} color="var(--color-text-secondary)" strokeWidth={1.5} />
          </div>
          <p className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Sin resultados</p>
          <p className="font-caption text-sm text-[var(--color-text-secondary)] text-center max-w-xs">
            No se encontraron documentos con los filtros aplicados. Intente con otros criterios de búsqueda.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-muted)]">
        <div className="flex items-center gap-2">
          <Icon name="FileText" size={16} color="var(--color-primary)" strokeWidth={2} />
          <span className="font-caption font-medium text-sm text-[var(--color-text-primary)]">
            Documentos de Cliente
          </span>
          <span className="bg-[var(--color-primary)] text-white text-xs font-data px-2 py-0.5 rounded-full">
            {totalResults}
          </span>
        </div>
        <p className="font-caption text-xs text-[var(--color-text-secondary)] hidden sm:block">
          Haga clic en una fila para ver el detalle de lotes
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-background)]">
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider">
                Documento / Fecha
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider">
                Cliente
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider hidden md:table-cell">
                Avance
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider">
                Estado
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider hidden lg:table-cell">
                Fecha Compromiso
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider hidden sm:table-cell">
                Prioridad
              </th>
              <th className="px-3 md:px-4 py-3 text-left font-caption text-xs text-[var(--color-text-secondary)] font-semibold uppercase tracking-wider hidden sm:table-cell">
                Hoja Viajera
              </th>
            </tr>
          </thead>
          <tbody>
            {orders?.map(order => (
              <OrderRow key={order?.idDocumento} order={order} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}