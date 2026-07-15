import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const ESTATUS_COLORS = {
  en_progreso: 'bg-blue-100 text-blue-800 border-blue-200',
  en_espera: 'bg-amber-100 text-amber-800 border-amber-200',
  completado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelado: 'bg-red-100 text-red-800 border-red-200',
};

const PRIORIDAD_COLORS = {
  alta: 'bg-red-100 text-red-700 border-red-200',
  media: 'bg-amber-100 text-amber-700 border-amber-200',
  baja: 'bg-slate-100 text-slate-600 border-slate-200',
};

function getEstatusBadge(estatus) {
  if (!estatus) return <span className="text-text-secondary text-xs">—</span>;
  const color = ESTATUS_COLORS?.[estatus?.clave] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
      {estatus?.nombre || estatus?.clave}
    </span>
  );
}

function getPrioridadBadge(prioridad) {
  if (!prioridad) return <span className="text-text-secondary text-xs">—</span>;
  const color = PRIORIDAD_COLORS?.[prioridad?.clave] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
      {prioridad?.nombre || prioridad?.clave}
    </span>
  );
}

export default function LotRegistrationTable() {
  const [lineas, setLineas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [filterEstatus, setFilterEstatus] = useState('');
  const [filterPrioridad, setFilterPrioridad] = useState('');
  const [catEstatus, setCatEstatus] = useState([]);
  const [catPrioridades, setCatPrioridades] = useState([]);

  const fetchCatalogs = useCallback(async () => {
    try {
      const [estRes, prioRes] = await Promise.all([
        supabase?.from('cat_estatus')?.select('id, nombre, clave')?.order('orden'),
        supabase?.from('cat_prioridades')?.select('id, nombre, clave')?.order('orden'),
      ]);
      setCatEstatus(estRes?.data || []);
      setCatPrioridades(prioRes?.data || []);
    } catch (err) {
      console.error('Error loading catalogs:', err?.message);
    }
  }, []);

  const fetchLineas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase?.from('lineas_pedido')?.select(`
          id,
          numero_parte,
          herramienta,
          descripcion,
          cantidad,
          lote_id,
          created_at,
          documento:documentos_cliente(
            id,
            documento_id,
            fecha_compromiso,
            cliente:cat_clientes(id, nombre)
          ),
          herramienta_cat:cat_herramientas(id, numero_parte, descripcion),
          prioridad:cat_prioridades(id, nombre, clave),
          estatus:cat_estatus(id, nombre, clave)
        `)?.order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setLineas(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar las líneas de pedido');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogs();
    fetchLineas();
  }, [fetchCatalogs, fetchLineas]);

  const filteredLineas = useMemo(() => {
    return lineas?.filter(linea => {
      const q = search?.toLowerCase();
      const clienteNombre = linea?.documento?.cliente?.nombre || '';
      const herramientaNombre = linea?.herramienta || linea?.herramienta_cat?.descripcion || '';
      const numeroParte = linea?.numero_parte || '';
      const loteId = linea?.lote_id || '';

      const matchSearch = !q ||
        numeroParte?.toLowerCase()?.includes(q) ||
        herramientaNombre?.toLowerCase()?.includes(q) ||
        clienteNombre?.toLowerCase()?.includes(q) ||
        loteId?.toLowerCase()?.includes(q) ||
        linea?.documento?.documento_id?.toLowerCase()?.includes(q);

      const matchEstatus = !filterEstatus || linea?.estatus?.clave === filterEstatus;
      const matchPrioridad = !filterPrioridad || linea?.prioridad?.clave === filterPrioridad;

      return matchSearch && matchEstatus && matchPrioridad;
    });
  }, [lineas, search, filterEstatus, filterPrioridad]);

  const clearFilters = () => {
    setSearch('');
    setFilterEstatus('');
    setFilterPrioridad('');
  };

  const hasFilters = search || filterEstatus || filterPrioridad;

  return (
    <div className="mt-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-foreground)] flex items-center gap-2">
            <Icon name="ClipboardList" size={20} className="text-[var(--color-primary)]" />
            Líneas de Pedido
          </h2>
          <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">
            Líneas de pedido registradas con cliente, herramienta, cantidad, estatus y prioridad
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          iconName="RefreshCw"
          iconPosition="left"
          iconSize={14}
          onClick={fetchLineas}
        >
          Actualizar
        </Button>
      </div>
      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-3 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg">
          <Icon name="AlertCircle" size={16} className="text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700 flex-1">{error}</p>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
            <Icon name="X" size={14} />
          </button>
        </div>
      )}
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Icon name="Search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e?.target?.value)}
            placeholder="Buscar por número de parte, herramienta, cliente, lote..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--color-border)] rounded-lg bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <select
          value={filterEstatus}
          onChange={e => setFilterEstatus(e?.target?.value)}
          className="px-3 py-2 text-sm border border-[var(--color-border)] rounded-lg bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          <option value="">Todos los estatus</option>
          {catEstatus?.map(e => <option key={e?.id} value={e?.clave}>{e?.nombre}</option>)}
        </select>
        <select
          value={filterPrioridad}
          onChange={e => setFilterPrioridad(e?.target?.value)}
          className="px-3 py-2 text-sm border border-[var(--color-border)] rounded-lg bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          <option value="">Todas las prioridades</option>
          {catPrioridades?.map(p => <option key={p?.id} value={p?.clave}>{p?.nombre}</option>)}
        </select>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] border border-[var(--color-border)] rounded-lg hover:bg-[var(--color-muted)] transition-colors whitespace-nowrap"
          >
            <Icon name="X" size={13} />
            Limpiar
          </button>
        )}
      </div>
      {/* Table */}
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Icon name="Loader2" size={32} className="text-[var(--color-primary)] animate-spin" />
            <p className="text-sm text-[var(--color-muted-foreground)]">Cargando líneas de pedido...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--color-muted)] border-b border-[var(--color-border)]">
                  {['ODC / Lote', 'Cliente', 'Herramienta', 'Núm. Parte', 'Cantidad', 'Estatus', 'Prioridad', 'F. Compromiso']?.map(col => (
                    <th key={col} className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-muted-foreground)] uppercase tracking-wide whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredLineas?.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Icon name="SearchX" size={36} className="text-[var(--color-muted-foreground)] opacity-50" />
                        <p className="text-sm text-[var(--color-muted-foreground)]">
                          {hasFilters ? 'No se encontraron líneas con los filtros aplicados' : 'No hay líneas de pedido registradas'}
                        </p>
                        {hasFilters && (
                          <Button variant="outline" size="sm" onClick={clearFilters}>Limpiar filtros</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLineas?.map(linea => (
                    <tr key={linea?.id} className="hover:bg-[var(--color-muted)]/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-xs font-semibold text-[var(--color-primary)]">
                            {linea?.documento?.documento_id || '—'}
                          </span>
                          {linea?.lote_id && (
                            <span className="font-mono text-xs text-[var(--color-muted-foreground)]">
                              {linea?.lote_id}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[var(--color-foreground)] max-w-[160px] truncate block" title={linea?.documento?.cliente?.nombre}>
                          {linea?.documento?.cliente?.nombre || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[var(--color-foreground)] max-w-[200px] truncate block" title={linea?.herramienta || linea?.herramienta_cat?.descripcion}>
                          {linea?.herramienta || linea?.herramienta_cat?.descripcion || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-[var(--color-foreground)]">
                          {linea?.numero_parte || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-data font-semibold text-[var(--color-foreground)]">
                          {linea?.cantidad ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{getEstatusBadge(linea?.estatus)}</td>
                      <td className="px-4 py-3">{getPrioridadBadge(linea?.prioridad)}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[var(--color-muted-foreground)]">
                          {linea?.documento?.fecha_compromiso
                            ? new Date(linea?.documento?.fecha_compromiso)?.toLocaleDateString('es-MX')
                            : '—'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && filteredLineas?.length > 0 && (
          <div className="px-4 py-3 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-muted-foreground)]">
            <span>Mostrando {filteredLineas?.length} de {lineas?.length} líneas de pedido</span>
            <button
              onClick={fetchLineas}
              className="flex items-center gap-1.5 hover:text-[var(--color-foreground)] transition-colors"
            >
              <Icon name="RefreshCw" size={12} />
              Actualizar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
