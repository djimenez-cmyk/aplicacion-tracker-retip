import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';

// Autocomplete for descripcion field (same pattern as order-reception)
function DescripcionAutocomplete({ value, onChange, herramientas }) {
  const [inputValue, setInputValue] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [filtered, setFiltered] = useState([]);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const containerRef = useRef(null);
  const inputRef = useRef(null);



  useEffect(() => {
    setInputValue(value || '');
  }, [value]);

  useEffect(() => {
    if (!inputValue?.trim()) { setFiltered([]); return; }
    const q = inputValue?.toLowerCase();
    setFiltered(herramientas?.filter(h => (h?.descripcion || '')?.toLowerCase()?.includes(q)) || []);
  }, [inputValue, herramientas]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef?.current && !containerRef?.current?.contains(e?.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFocus = () => {
    if (!inputRef?.current || !containerRef?.current) return;

    const inputRect = inputRef.current.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    // Posición relativa al contenedor
    setDropdownPos({
      top: inputRect.bottom - containerRect.top + 4,
      left: inputRect.left - containerRect.left,
      width: inputRect.width
    });

    if (inputValue?.trim() && filtered?.length > 0) {
      setOpen(true);
    }
};

  const handleChange = (e) => {
    setInputValue(e?.target?.value);
    onChange(e?.target?.value);
    setOpen(true);
  };

  const handleSelect = (h) => {
    setInputValue(h?.descripcion || '');
    onChange(h?.descripcion || '');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleChange}
        onFocus={handleFocus}
        placeholder="Buscar descripción..."
        autoComplete="off"
        className="h-9 w-full px-3 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
      />
      {open && filtered?.length > 0 && (
        <ul
          className="absolute z-40 bg-card border border-border rounded-md shadow-lg max-h-48 overflow-y-auto"
          style={{ top: dropdownPos?.top, left: dropdownPos?.left, width: dropdownPos?.width }}
        >
          {filtered?.map(h => (
            <li
              key={h?.id}
              onMouseDown={(e) => { e?.preventDefault(); handleSelect(h); }}
              className="px-3 py-2 cursor-pointer hover:bg-muted transition-colors"
            >
              <span className="text-xs font-semibold text-text-secondary mr-2">{h?.numero_parte}</span>
              <span className="text-sm text-foreground">{h?.descripcion}</span>
            </li>
          ))}
        </ul>
      )}
      {open && inputValue?.trim() && filtered?.length === 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg px-3 py-2">
          <span className="text-xs text-text-secondary">Sin coincidencias</span>
        </div>
      )}
    </div>
  );
}

function EstatusBadge({ estado }) {
  if (estado === 'EP') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      En Proceso
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 border border-yellow-200">
      <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
      En Espera
    </span>
  );
}

export default function LotesEjecucion() {
  const [lotes, setLotes] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [filterOCte, setFilterOCte] = useState('');
  const [filterLote, setFilterLote] = useState('');
  const [filterCliente, setFilterCliente] = useState('');
  const [filterProceso, setFilterProceso] = useState('');
  const [filterEstatus, setFilterEstatus] = useState('');
  const [filterHerramienta, setFilterHerramienta] = useState('');
  const [filterDescripcion, setFilterDescripcion] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch matriz_proceso (same as lot-matrix-view)
      const { data: matrizData, error: matrizError } = await supabase
        ?.from('matriz_proceso')
        ?.select('linea_pedido_id, lote_id, proceso_objetivo_id, proceso_objetivo_nombre, estado, scrap_total_lote');
      if (matrizError) throw matrizError;

      const lineaIds = [...new Set((matrizData || []).map(l => l.linea_pedido_id))];

      let lotesData = [];
      if (lineaIds?.length > 0) {
        const { data: lp, error: lpError } = await supabase
          ?.from('lineas_pedido')
          ?.select(`
            id,
            lote_id,
            cantidad,
            created_at,
            herramienta_id,
            herramienta_cat:cat_herramientas(id, numero_parte, descripcion),
            documento:documentos_cliente(
              id,
              documento_id,
              fecha_compromiso,
              cliente:cat_clientes(id, nombre)
            ),
            estatus:cat_estatus(id, nombre, clave),
            prioridad:cat_prioridades(id, nombre, clave)
          `)
          ?.in('id', lineaIds);
        if (lpError) throw lpError;
        lotesData = lp || [];
      }

      // Fetch catalogs
      const [clientesRes, procesosRes, herramientasRes] = await Promise.all([
        supabase?.from('cat_clientes')?.select('id, nombre')?.eq('estado', true)?.order('nombre'),
        supabase?.from('cat_procesos')?.select('id, nombre, orden')?.eq('estado', true)?.order('orden', { ascending: true }),
        supabase?.from('cat_herramientas')?.select('id, numero_parte, descripcion')?.eq('estado', true)?.order('numero_parte'),
      ]);

      // Enrich lotes with matrix info
      const enriched = (matrizData || [])?.map(m => {
        const lp = lotesData?.find(l => l?.id === m?.linea_pedido_id);
        return {
          ...m,
          linea_pedido: lp || null,
          cliente_id: lp?.documento?.cliente?.id || '',
          cliente_nombre: lp?.documento?.cliente?.nombre || '',
          odc: lp?.documento?.documento_id || '',
          fecha_recepcion: lp?.created_at || null,
          fecha_compromiso: lp?.documento?.fecha_compromiso || null,
          herramienta_numero: lp?.herramienta_cat?.numero_parte || '',
          herramienta_descripcion: lp?.herramienta_cat?.descripcion || '',
          herramienta_id: lp?.herramienta_cat?.id || '',
          cantidad: lp?.cantidad || 0,
          estatus_clave: lp?.estatus?.clave || '',
        };
      });

      setLotes(enriched);
      setClientes(clientesRes?.data || []);
      setProcesos(procesosRes?.data || []);
      setHerramientas(herramientasRes?.data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredLotes = useMemo(() => {
    return lotes?.filter(lote => {
      // Exclude completed/cancelled
      if (lote?.estatus_clave === 'completado' || lote?.estatus_clave === 'cancelado') return false;

      if (filterOCte && !lote?.odc?.toLowerCase()?.includes(filterOCte?.toLowerCase())) return false;
      if (filterLote && !lote?.lote_id?.toLowerCase()?.includes(filterLote?.toLowerCase())) return false;
      if (filterCliente && lote?.cliente_id !== filterCliente) return false;
      if (filterProceso && lote?.proceso_objetivo_id !== filterProceso) return false;
      if (filterEstatus && lote?.estado !== filterEstatus) return false;
      if (filterHerramienta && !lote?.herramienta_numero?.toLowerCase()?.includes(filterHerramienta?.toLowerCase())) return false;
      if (filterDescripcion && !lote?.herramienta_descripcion?.toLowerCase()?.includes(filterDescripcion?.toLowerCase())) return false;
      return true;
    });
  }, [lotes, filterOCte, filterLote, filterCliente, filterProceso, filterEstatus, filterHerramienta, filterDescripcion]);

  useEffect(() => { console.log(filteredLotes); }, [filteredLotes]);

  const hasActiveFilters = filterOCte || filterLote || filterCliente || filterProceso || filterEstatus || filterHerramienta || filterDescripcion;

  const clearFilters = () => {
    setFilterOCte('');
    setFilterLote('');
    setFilterCliente('');
    setFilterProceso('');
    setFilterEstatus('');
    setFilterHerramienta('');
    setFilterDescripcion('');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr)?.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return '—'; }
  };

  const estatusOptions = [
    { value: '', label: 'Todos' },
    { value: 'EP', label: 'En Proceso' },
    { value: 'P', label: 'En Espera' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <main className="pt-16">
        {/* Header */}
        <div className="border-b border-border bg-card px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Icon name="ClipboardList" size={18} color="var(--color-primary)" strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground leading-tight">Lotes Ejecución</h1>
                <p className="text-xs text-text-secondary mt-0.5">Seguimiento de lotes en proceso de producción</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-secondary bg-muted px-2.5 py-1 rounded-full">
                {filteredLotes?.length} lote{filteredLotes?.length !== 1 ? 's' : ''}
              </span>
              <button
                onClick={fetchData}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon name="RefreshCw" size={14} color="currentColor" strokeWidth={2} className={loading ? 'animate-spin' : ''} />
                <span>Actualizar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-4 bg-card border-b border-border">
          <div className="flex flex-wrap gap-3 items-end">
            {/* O.Cte */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-xs font-medium text-text-secondary">O. Cliente</label>
              <input
                type="text"
                value={filterOCte}
                onChange={e => setFilterOCte(e?.target?.value)}
                placeholder="Buscar ODC..."
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            {/* Lote */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-xs font-medium text-text-secondary">Lote</label>
              <input
                type="text"
                value={filterLote}
                onChange={e => setFilterLote(e?.target?.value)}
                placeholder="Buscar lote..."
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            {/* Cliente selector */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <label className="text-xs font-medium text-text-secondary">Cliente</label>
              <select
                value={filterCliente}
                onChange={e => setFilterCliente(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                <option value="">Todos los clientes</option>
                {clientes?.map(c => <option key={c?.id} value={c?.id}>{c?.nombre}</option>)}
              </select>
            </div>

            {/* Proceso selector */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <label className="text-xs font-medium text-text-secondary">Proceso</label>
              <select
                value={filterProceso}
                onChange={e => setFilterProceso(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                <option value="">Todos los procesos</option>
                {procesos?.map(p => <option key={p?.id} value={p?.id}>{p?.nombre}</option>)}
              </select>
            </div>

            {/* Estatus */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-xs font-medium text-text-secondary">Estatus</label>
              <select
                value={filterEstatus}
                onChange={e => setFilterEstatus(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                {estatusOptions?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
              </select>
            </div>

            {/* # Herramienta */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-xs font-medium text-text-secondary"># Herramienta</label>
              <input
                type="text"
                value={filterHerramienta}
                onChange={e => setFilterHerramienta(e?.target?.value)}
                placeholder="Núm. herramienta..."
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            {/* Descripcion autocomplete */}
            <div className="flex flex-col gap-1 min-w-[200px]">
              <label className="text-xs font-medium text-text-secondary">Descripción</label>
              <DescripcionAutocomplete
                value={filterDescripcion}
                onChange={setFilterDescripcion}
                herramientas={herramientas}
              />
            </div>

            {/* Clear filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="h-9 flex items-center gap-1.5 px-3 text-sm rounded-md border border-border text-text-secondary hover:text-foreground hover:bg-muted transition-all self-end"
              >
                <Icon name="X" size={13} color="currentColor" strokeWidth={2} />
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Icon name="Loader2" size={32} color="var(--color-primary)" strokeWidth={1.5} className="animate-spin" />
              <p className="text-sm text-text-secondary">Cargando lotes en ejecución...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <Icon name="AlertCircle" size={22} color="var(--color-destructive)" strokeWidth={1.5} />
              </div>
              <p className="text-sm text-destructive font-medium">{error}</p>
              <button onClick={fetchData} className="text-sm text-primary hover:underline">Reintentar</button>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted/60 border-b border-border">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">O. Cliente</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Lote</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Fecha Recepción</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Cliente</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Núm. Herramienta</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Descripción</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary whitespace-nowrap">Cant. Inicial</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary whitespace-nowrap">Scrap</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Sig. Proceso</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Estatus</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap">Fecha Compromiso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLotes?.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="px-4 py-16 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                              <Icon name="Inbox" size={22} color="var(--color-text-secondary)" strokeWidth={1.5} />
                            </div>
                            <p className="text-sm text-text-secondary">
                              {hasActiveFilters ? 'No hay lotes que coincidan con los filtros' : 'No hay lotes en ejecución'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredLotes?.map((lote, idx) => (
                        <tr
                          key={`${lote?.linea_pedido_id}-${lote?.lote_id}-${idx}`}
                          className="border-b border-border/50 last:border-b-0 hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-4 py-3 text-foreground font-medium whitespace-nowrap">{lote?.odc || '—'}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="text-xs bg-muted px-2 py-0.5 rounded text-foreground">{lote?.lote_id || '—'}</span>
                          </td>
                          <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDate(lote?.fecha_recepcion)}</td>
                          <td className="px-4 py-3 text-foreground whitespace-nowrap">{lote?.cliente_nombre || '—'}</td>
                          <td className="px-4 py-3 text-foreground whitespace-nowrap">{lote?.herramienta_numero || '—'}</td>
                          <td className="px-4 py-3 text-foreground max-w-[200px] truncate" title={lote?.herramienta_descripcion}>{lote?.herramienta_descripcion || '—'}</td>
                          <td className="px-4 py-3 text-right text-foreground whitespace-nowrap">{lote?.cantidad ?? '—'}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {lote?.scrap_total_lote > 0
                              ? <span className="text-red-600 font-medium">{lote?.scrap_total_lote}</span>
                              : <span className="text-text-secondary">{lote?.scrap_total_lote ?? '—'}</span>
                            }
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {lote?.proceso_objetivo_nombre
                              ? <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{lote?.proceso_objetivo_nombre}</span>
                              : <span className="text-text-secondary text-xs">—</span>
                            }
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <EstatusBadge estado={lote?.estado} />
                          </td>
                          <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDate(lote?.fecha_compromiso)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
