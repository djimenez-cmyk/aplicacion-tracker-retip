import React, { useState, useCallback, useEffect } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import Icon from 'components/AppIcon';
import SearchPanel from './components/SearchPanel';
import SummaryKPIs from './components/SummaryKPIs';
import ResultsTable from './components/ResultsTable';
import ExportPanel from './components/ExportPanel';
import { supabase } from '../../lib/supabase';

async function fetchOrders(filters = {}) {
  // Build base query: documentos_cliente + cliente + lineas_pedido + estatus + prioridad
  let query = supabase?.from('documentos_cliente')?.select(`
      id,
      documento_id,
      fecha_recepcion,
      fecha_compromiso,
      estado,
      observaciones,
      cat_clientes (
        id,
        nombre,
        contacto
      ),
      lineas_pedido (
        id,
        numero_parte,
        herramienta,
        cantidad,
        lote_id,
        cat_estatus (
          clave,
          nombre
        ),
        cat_herramientas(
          descripcion
        ),
        cat_prioridades (
          clave,
          nombre,
          color
        )
      )
    `)?.order('fecha_recepcion', { ascending: false });

  // Filter by cliente
  if (filters?.clienteId) {
    query = query?.eq('cliente_id', filters?.clienteId);
  }

  // Filter by documento_id text
  if (filters?.documentoId) {
    query = query?.ilike('documento_id', `%${filters?.documentoId}%`);
  }

  // Filter by fecha
  if (filters?.fechaDesde) {
    query = query?.gte('fecha_recepcion', filters?.fechaDesde);
  }
  if (filters?.fechaHasta) {
    query = query?.lte('fecha_recepcion', filters?.fechaHasta);
  }

  const { data: docs, error } = await query;
  if (error) throw error;

  // Get all lote_ids from lineas_pedido to fetch operador_registros
  const allLoteIds = [];
  const allLineaIds = [];
  docs?.forEach(doc => {
    doc?.lineas_pedido?.forEach(lp => {
      if (lp?.lote_id) allLoteIds?.push(lp?.lote_id);
      allLineaIds?.push(lp?.id);
    });
  });

  // Fetch operador_registros for these lineas
  let registros = [];
  if (allLineaIds?.length > 0) {
    const { data: regs } = await supabase?.from('operador_registros')?.select('id, linea_pedido_id, lote_id, proceso_id, accion, piezas_buenas, piezas_scrap, created_at, cat_procesos(nombre, tipo)')?.in('linea_pedido_id', allLineaIds);
    registros = regs || [];
  }

  // Fetch herramienta_procesos to know total route length per herramienta
  const herramientaIds = [...new Set(docs?.flatMap(d => d?.lineas_pedido?.map(lp => lp?.herramienta_id)).filter(Boolean))];
  let herramientaProcesos = [];
  if (herramientaIds?.length > 0) {
    const { data: hp } = await supabase?.from('herramienta_procesos')?.select('herramienta_id, proceso_id, orden, descripcion')?.in('herramienta_id', herramientaIds);
    herramientaProcesos = hp || [];
  }

  // Build orders array
  const orders = docs?.map(doc => {
    const lineas = doc?.lineas_pedido || [];
    const totalLotes = lineas?.length;

    const lotes = lineas?.map(lp => {
      const lpRegistros = registros?.filter(r => r?.linea_pedido_id === lp?.id);
      const terminoReg = lpRegistros?.find(r => r?.accion === 'termino');
      const inicioReg = lpRegistros?.find(r => r?.accion === 'inicio');
      const scrapTotal = lpRegistros?.filter(r => r?.accion === 'scrap')?.reduce((s, r) => s + (r?.piezas_scrap || 0), 0);
      const piezasBuenas = terminoReg?.piezas_buenas ?? inicioReg?.piezas_buenas ?? 0;

      // Determine proceso actual: last inicio registro
      const inicioRegs = lpRegistros?.filter(r => r?.accion === 'inicio');
      const lastInicio = inicioRegs?.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))?.[0];
      const procesoActual = lastInicio?.cat_procesos?.nombre || '—';

      // Determine avance: count completed processes based on piezas_buenas >= cantidad - scrap_acumulado
      const routeForLot = herramientaProcesos
        ?.filter(hp => hp?.herramienta_id === lp?.herramienta_id)
        ?.sort((a, b) => (a?.orden || 0) - (b?.orden || 0));
      const routeSteps = routeForLot?.length || 1;

      let completedProcesses = 0;
      let scrapAcumulado = 0;
      for (const step of (routeForLot || [])) {
        // Get scrap for this process
        const stepScrap = lpRegistros
          ?.filter(r => r?.proceso_id === step?.proceso_id && r?.accion === 'scrap')
          ?.reduce((s, r) => s + (r?.piezas_scrap || 0), 0);
        scrapAcumulado += stepScrap;

        // Get piezas_buenas from termino registro for this process
        const terminoForStep = lpRegistros
          ?.filter(r => r?.proceso_id === step?.proceso_id && r?.accion === 'termino')
          ?.sort((a, b) => new Date(b?.created_at) - new Date(a?.created_at))?.[0];
        const piezasBuenasStep = terminoForStep?.piezas_buenas ?? 0;

        // A process is completed when piezas_buenas >= cantidad - scrap_acumulado
        const cantidadRequerida = (lp?.cantidad || 0) - scrapAcumulado;
        if (terminoForStep && piezasBuenasStep >= cantidadRequerida) {
          completedProcesses++;
        }
      }

      const avance = routeSteps > 0 ? Math.min(100, Math.round((completedProcesses / routeSteps) * 100)) : 0;

      // Determine estado
      const estatusClave = lp?.cat_estatus?.clave;
      let estado = 'en_proceso';
      if (estatusClave === 'completado') estado = 'terminado';
      else if (estatusClave === 'cancelado') estado = 'cancelado';
      else if (estatusClave === 'en_espera') estado = 'en_espera';
      //else if (terminoReg) estado = 'terminado';
      //else if (inicioReg) estado = 'en_proceso';
      else estado = 'en_espera';
      //console.log(lp);
      const descripcion = lp?.cat_herramientas?.descripcion;
      //console.log(descripcion);

      return {
        idLote: lp?.lote_id || lp?.id?.slice(0, 8),
        numeroParte: lp?.numero_parte || lp?.herramienta,
        procesoActual,
        cantidad: lp?.cantidad || 0,
        piezasBuenas,
        piezasScrap: scrapTotal,
        descripcion: descripcion,
        avance,
        estado,
        prioridad: lp?.cat_prioridades?.clave || 'media',
      };
    });

    // Filter by numero_parte
    if (filters?.numeroParte) {
      const np = filters?.numeroParte?.toLowerCase();
      if (!lotes?.some(l => l?.numeroParte?.toLowerCase()?.includes(np))) return null;
    }
    // Filter by loteId
    if (filters?.loteId) {
      const lid = filters?.loteId?.toLowerCase();
      if (!lotes?.some(l => l?.idLote?.toLowerCase()?.includes(lid))) return null;
    }

    const lotesTerminados = lotes?.filter(l => l?.estado === 'terminado')?.length;
    const avanceGeneral = totalLotes > 0 ? Math.round(lotes?.reduce((s, l) => s + l?.avance, 0) / totalLotes) : 0;

    // Determine document estado dynamically based on lineas_pedido cat_estatus
    const lineaStatuses = lineas?.map(lp => lp?.cat_estatus?.clave || 'pendiente');
    let docEstado;
    if (lineaStatuses?.length === 0) {
      docEstado = 'pendiente';
    } else if (lineaStatuses?.every(s => s === 'completado')) {
      docEstado = 'completado';
    } else if (lineaStatuses?.every(s => s === 'pendiente' || s === 'en_espera' || !s)) {
      docEstado = 'pendiente';
    } else {
      docEstado = 'en_proceso';
    }

    // Filter by estado
    if (filters?.estado && docEstado !== filters?.estado) return null;

    // Determine prioridad from lineas
    const prioridades = lotes?.map(l => l?.prioridad);
    let prioridad = 'baja';
    if (prioridades?.includes('alta')) prioridad = 'alta';
    else if (prioridades?.includes('media')) prioridad = 'media';

    // Filter by prioridad
    if (filters?.prioridad && prioridad !== filters?.prioridad) return null;

    const today = new Date()?.toISOString()?.split('T')?.[0];
    const diasRetraso = doc?.fecha_compromiso && doc?.fecha_compromiso < today
      ? Math.floor((today - doc?.fecha_compromiso) / (1000 * 60 * 60 * 24))
      : 0;

    const formatDate = (d) => {
      if (!d) return '—';
      const dt = new Date(d + 'T00:00:00');
      return dt?.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    return {
      id: doc?.id,
      idDocumento: doc?.documento_id,
      cliente: doc?.cat_clientes?.nombre || '—',
      contacto: doc?.cat_clientes?.contacto || '—',
      fechaRecepcion: formatDate(doc?.fecha_recepcion),
      fechaCompromiso: formatDate(doc?.fecha_compromiso),
      estado: docEstado,
      prioridad,
      avanceGeneral,
      totalLotes,
      lotesTerminados,
      diasRetraso,
      lotes,
    };
  })?.filter(Boolean);

  return orders;
}

export default function SalesStatusPortal() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [activeFilters, setActiveFilters] = useState({});

  const loadOrders = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const data = await fetchOrders(filters);
      setOrders(data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Error loading orders:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders({});
  }, [loadOrders]);

  const handleSearch = useCallback(async (filters) => {
    setHasSearched(true);
    setActiveFilters(filters);
    await loadOrders(filters);
  }, [loadOrders]);

  const handleClear = useCallback(() => {
    setHasSearched(false);
    setActiveFilters({});
    loadOrders({});
  }, [loadOrders]);

  const handleExport = (format) => {
    // Export action placeholder
  };

  const formatTime = (date) =>
    date?.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      <div className="pt-[60px]">
        {/* Page Header */}
        <div className="bg-[var(--color-card)] border-b border-[var(--color-border)] shadow-sm">
          <div className="max-w-screen-xl mx-auto px-4 md:px-6 lg:px-8 py-4 md:py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-[var(--color-primary)] flex items-center justify-center flex-shrink-0">
                  <Icon name="TrendingUp" size={22} color="white" strokeWidth={2} />
                </div>
                <div>
                  <h1 className="font-heading font-bold text-lg md:text-xl text-[var(--color-text-primary)]">
                    Portal de Estatus de Ventas
                  </h1>
                  <p className="font-caption text-xs md:text-sm text-[var(--color-text-secondary)]">
                    Consulta de pedidos, lotes y fechas de entrega estimadas
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-caption text-[var(--color-text-secondary)]">
                <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                <span>Actualizado: {formatTime(lastRefresh)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-screen-xl mx-auto px-4 md:px-6 lg:px-8 py-4 md:py-6 space-y-4 md:space-y-5">

          {/* KPI Summary */}
          <SummaryKPIs orders={orders} loading={loading} />

          {/* Search Panel */}
          <SearchPanel onSearch={handleSearch} onClear={handleClear} loading={loading} />

          {/* Export Panel */}
          <ExportPanel resultCount={orders?.length} onExport={handleExport} />

          {/* Results Table */}
          <ResultsTable
            orders={orders}
            loading={loading}
            totalResults={orders?.length}
          />

          {/* Footer note */}
          <div className="flex items-center justify-center gap-2 py-2">
            <Icon name="Info" size={14} color="var(--color-text-secondary)" strokeWidth={2} />
            <p className="font-caption text-xs text-[var(--color-text-secondary)] text-center">
              Las fechas estimadas se calculan en base a la capacidad de producción actual y colas de proceso.
              Haga clic en cualquier fila para expandir el detalle de lotes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}