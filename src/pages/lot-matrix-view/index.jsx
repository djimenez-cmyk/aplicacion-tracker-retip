import React, { useState, useEffect, useMemo, useCallback } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function LotMatrixView() {
  const [procesos, setProcesos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Filters
  const [filterODC, setFilterODC] = useState('');
  const [filterCliente, setFilterCliente] = useState('');
  const [filterHerramienta, setFilterHerramienta] = useState('');
  const [filterEstatus, setFilterEstatus] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      
      // 1. Fetch all active processes (catalog)
      const { data: procesosData, error: procError } = await supabase?.from('cat_procesos')?.select('id, nombre, orden,tipo')?.eq('estado', true)?.order('orden', { ascending: true });
      if (procError) throw procError;

      


      

      // 3. Fetch herramienta_procesos (route per tool)
      const { data: herramientaProcesos, error: hpError } = await supabase?.from('herramienta_procesos')?.select('herramienta_id, proceso_id, orden')?.order('orden', { ascending: true });
      if (hpError) throw hpError;

      /*
      // 4. Fetch operador_registros to know completed processes per lot
      const lotIds = (lotesData || [])?.map(l => l?.id)?.filter(Boolean);
      let registrosTermino = [];
      let registrosInicio = [];
      if (lotIds?.length > 0) {
        // Fetch "termino" records to know completed processes
        const { data: regTerminoData, error: regTerminoError } = await supabase
          ?.from('operador_registros')
          ?.select('linea_pedido_id, proceso_id, accion, created_at')
          ?.in('linea_pedido_id', lotIds)
          ?.eq('accion', 'termino');
        if (!regTerminoError) registrosTermino = regTerminoData || [];

        // Fetch "inicio" records to know which lots are currently active
        const { data: regInicioData, error: regInicioError } = await supabase
          ?.from('operador_registros')
          ?.select('linea_pedido_id, proceso_id, accion, created_at')
          ?.in('linea_pedido_id', lotIds)
          ?.eq('accion', 'inicio');
        if (!regInicioError) registrosInicio = regInicioData || [];
      }
      */

      // 5. Fetch clientes and herramientas for filters
      const { data: clientesData } = await supabase?.from('cat_clientes')?.select('id, nombre')?.eq('estado', true)?.order('nombre');
      const { data: herramientasData } = await supabase?.from('cat_herramientas')?.select('id, numero_parte,descripcion')?.eq('estado', true)?.order('numero_parte');

      /*
      // Build completed processes map: lotId -> Set of proceso_id
      const completedByLot = {};
      for (const reg of registrosTermino) {
        if (!reg?.linea_pedido_id) continue;
        if (!completedByLot?.[reg?.linea_pedido_id]) completedByLot[reg.linea_pedido_id] = new Set();
        completedByLot?.[reg?.linea_pedido_id]?.add(reg?.proceso_id);
      }

      // Build active processes map: lotId -> Set of proceso_id that have inicio but no termino
      // A process is "active" if it has an inicio record but NOT a termino record
      const activeByLot = {};
      for (const reg of registrosInicio) {
        if (!reg?.linea_pedido_id) continue;
        const completed = completedByLot?.[reg?.linea_pedido_id] || new Set();
        // Only mark as active if this process hasn't been completed (terminated)
        if (!completed?.has(reg?.proceso_id)) {
          if (!activeByLot?.[reg?.linea_pedido_id]) activeByLot[reg.linea_pedido_id] = new Set();
          activeByLot?.[reg?.linea_pedido_id]?.add(reg?.proceso_id);
        }
      }

      // Build herramienta_procesos map: herramienta_id -> sorted list of proceso_id
      const routeByHerramienta = {};
      for (const hp of herramientaProcesos || []) {
        if (!routeByHerramienta?.[hp?.herramienta_id]) routeByHerramienta[hp.herramienta_id] = [];
        routeByHerramienta?.[hp?.herramienta_id]?.push({ proceso_id: hp?.proceso_id, orden: hp?.orden });
      }
      // Sort each route by orden
      for (const hId of Object.keys(routeByHerramienta)) {
        routeByHerramienta?.[hId]?.sort((a, b) => a?.orden - b?.orden);
      }

      // Compute next pending process for each lot
      const enrichedLotes = (lotesData || [])?.map(lote => {
        const herramientaId = lote?.herramienta_id || lote?.herramienta_cat?.id;
        const route = herramientaId ? (routeByHerramienta?.[herramientaId] || []) : [];
        const completed = completedByLot?.[lote?.id] || new Set();
        const active = activeByLot?.[lote?.id] || new Set();

        // Check if this lot has any currently active process
        const isActive = active?.size > 0;

        // Find the active process (if any)
        const activeProcesoId = isActive ? [...active]?.[0] : null;

        // Find first process in route not yet completed
        const nextProcess = route?.find(r => !completed?.has(r?.proceso_id));
        const nextProcesoId = nextProcess?.proceso_id || null;

        // If all processes completed or no route, mark as sin_ruta
        const allDone = route?.length > 0 && route?.every(r => completed?.has(r?.proceso_id));
        */

      const { data: lotesMatrix, error: lotesMatrixError } = await supabase?.from('matriz_proceso')?.select(`
        linea_pedido_id,
        lote_id,
        proceso_objetivo_id,
        proceso_objetivo_nombre,
        estado
      `);
      if (lotesMatrixError) throw lotesMatrixError;

      const lineaIds = [...new Set(lotesMatrix.map(l => l.linea_pedido_id))];

      const { data: lotesData, error: lotesError } = await supabase?.from('lineas_pedido')?.select(`
          id,
          lote_id,
          cantidad,
          created_at,
          herramienta_id,
          herramienta_cat:cat_herramientas(id, numero_parte, descripcion),
          documento:documentos_cliente(
            id,
            documento_id,
            cliente:cat_clientes(id, nombre)
          ),
          estatus:cat_estatus(id, nombre, clave),
          prioridad:cat_prioridades(id, nombre, clave)
        `)?.in('id', lineaIds);
      if (lotesError) throw lotesError;

      const loteInfo = lotesMatrix?.map(lote => ({
        ...lote,
        linea_pedido: lotesData?.find(lp => lp?.id === lote?.linea_pedido_id) || null
      }));

      //console.log(loteInfo);

      const enrichedLotes = (loteInfo || [])?.map(lote => {

        return {
          ...lote,
          nextProcesoId: lote?.proceso_objetivo_id,
          isActive: lote?.estado == 'P' ? false : true ,
          activeProcesoId: lote?.proceso_objetivo_id,
          estatus_clave: lote?.linea_pedido?.estatus?.clave || '',
          cliente_nombre: lote?.linea_pedido?.documento?.cliente?.nombre || '',
          cliente_id: lote?.linea_pedido?.documento?.cliente?.id || '',
          odc: lote?.linea_pedido?.documento?.documento_id || '',
          herramienta_numero: lote?.linea_pedido?.herramienta_cat?.numero_parte || '',
        };
      });

      setProcesos(procesosData || []);
      setLotes(enrichedLotes);
      setClientes(clientesData || []);
      setHerramientas(herramientasData || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);



  // Agrega esto justo antes de filteredLotes
const { procesosInternos, procesosExternos, procesosOrdenados } = useMemo(() => {
  const internos = procesos.filter(p => p.tipo === 'Interno');
  const externos = procesos.filter(p => p.tipo === 'Externo');
  return {
    procesosInternos: internos,
    procesosExternos: externos,
    procesosOrdenados: [...internos, ...externos] // Para mantener un solo recorrido en la tabla
  };
}, [procesos]);


  // Apply filters
  const filteredLotes = useMemo(() => {
    return lotes?.filter(lote => {
      // Exclude completed/cancelled lots
      if (lote?.estatus_clave === 'completado' || lote?.estatus_clave === 'cancelado') return false;

      if (filterODC && !lote?.odc?.toLowerCase()?.includes(filterODC?.toLowerCase())) return false;
      if (filterCliente && lote?.cliente_id !== filterCliente) return false;
      if (filterHerramienta && lote?.linea_pedido?.herramienta_cat?.id !== filterHerramienta) return false;
      if (filterEstatus && lote?.estado !== filterEstatus) return false;
      return true;
    });
  }, [lotes, filterODC, filterCliente, filterHerramienta, filterEstatus]);

  // Build matrix: proceso_id -> list of lotes
  const matrixData = useMemo(() => {
    const map = {};
    for (const proc of procesos) {
      map[proc.id] = [];
    }
    // Special bucket for lots with no route or all done
    map['__done__'] = [];
    map['__sin_ruta__'] = [];

    for (const lote of filteredLotes) {
      if (lote?.nextProcesoId === '__done__') {
        map?.['__done__']?.push(lote);
      } else if (lote?.nextProcesoId && map?.[lote?.nextProcesoId] !== undefined) {
        map?.[lote?.nextProcesoId]?.push(lote);
      } else if (!lote?.nextProcesoId) {
        map?.['__sin_ruta__']?.push(lote);
      }
    }
    return map;
  }, [procesos, filteredLotes]);

  // Count lotes per process for stats
  const totalLotesConProceso = useMemo(() => {
    return procesos?.reduce((sum, p) => sum + (matrixData?.[p?.id]?.length || 0), 0);
  }, [procesos, matrixData]);

  const estatusOptions = [
    { value: '', label: 'Todos los estatus' },
    { value: 'EP', label: 'En Progreso' },
    { value: 'P', label: 'En Espera' },
  ];

  const hasActiveFilters = filterODC || filterCliente || filterHerramienta || filterEstatus;

  const clearFilters = () => {
    setFilterODC('');
    setFilterCliente('');
    setFilterHerramienta('');
    setFilterEstatus('');
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <main className="pt-16">
        {/* Header */}
        <div className="border-b border-border bg-card px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Icon name="LayoutGrid" size={18} color="var(--color-primary)" strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground leading-tight">
                  Matriz de Procesos
                </h1>
                <p className="text-xs text-text-secondary mt-0.5">
                  Siguiente proceso pendiente por lote
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Legend */}
              <div className="flex items-center gap-3 text-xs text-text-secondary">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-green-100 border border-green-300 flex-shrink-0" />
                  <span>Activo / En proceso</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-yellow-100 border border-yellow-300 flex-shrink-0" />
                  <span>Pendiente</span>
                </div>
              </div>
              <span className="text-xs text-text-secondary bg-muted px-2.5 py-1 rounded-full">
                {filteredLotes?.length} lotes activos
              </span>
              <button
                onClick={fetchData}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon
                  name="RefreshCw"
                  size={14}
                  color="currentColor"
                  strokeWidth={2}
                  className={loading ? 'animate-spin' : ''}
                />
                <span>Actualizar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-4 bg-card border-b border-border">
          <div className="flex flex-wrap gap-3 items-end">
            {/* O.Cliente / ODC */}
            <div className="flex flex-col gap-1 min-w-[160px]">
              <label className="text-xs font-medium text-text-secondary">O. Cliente</label>
              <input
                type="text"
                value={filterODC}
                onChange={e => setFilterODC(e?.target?.value)}
                placeholder="Buscar ODC..."
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            {/* Cliente */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <label className="text-xs font-medium text-text-secondary">Cliente</label>
              <select
                value={filterCliente}
                onChange={e => setFilterCliente(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                <option value="">Todos los clientes</option>
                {clientes?.map(c => (
                  <option key={c?.id} value={c?.id}>{c?.nombre}</option>
                ))}
              </select>
            </div>

            {/* Herramienta */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <label className="text-xs font-medium text-text-secondary"># Herramienta</label>
              <select
                value={filterHerramienta}
                onChange={e => setFilterHerramienta(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                <option value="">Todas las herramientas</option>
                {herramientas?.map(h => (
                  <option key={h?.id} value={h?.id}>{h?.numero_parte} - {h?.descripcion}</option>
                ))}
              </select>
            </div>

            {/* Estatus */}
            <div className="flex flex-col gap-1 min-w-[160px]">
              <label className="text-xs font-medium text-text-secondary">Estatus</label>
              <select
                value={filterEstatus}
                onChange={e => setFilterEstatus(e?.target?.value)}
                className="h-9 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              >
                {estatusOptions?.map(opt => (
                  <option key={opt?.value} value={opt?.value}>{opt?.label}</option>
                ))}
              </select>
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
              <p className="text-sm text-text-secondary">Cargando matriz de procesos...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <Icon name="AlertCircle" size={22} color="var(--color-destructive)" strokeWidth={1.5} />
              </div>
              <p className="text-sm text-destructive font-medium">{error}</p>
              <button
                onClick={fetchData}
                className="text-sm text-primary hover:underline"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <>
              {/* Matrix Table - horizontal scroll */}
              <div className="rounded-lg border border-border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse" style={{ minWidth: `${procesos?.length * 160}px` }}>
<thead>
  {/* FILA 1: CATEGORÍAS CON COLORES DIFERENCIADOS */}
  <tr className="border-b border-border">
    {procesosInternos.length > 0 && (
      <th 
        colSpan={procesosInternos.length} 
        className="px-4 py-2 text-center border-r border-border bg-blue-50/50"
        style={{ borderTop: '4px solid #3b82f6' }} // Borde superior Azul
      >
        <div className="flex items-center justify-center gap-2">
          <Icon name="Home" size={14} className="text-blue-600" />
          <span className="text-[10px] font-black text-blue-700 uppercase tracking-widest">
           Procesos Internos
          </span>
        </div>
      </th>
    )}
    {procesosExternos.length > 0 && (
      <th 
        colSpan={procesosExternos.length} 
        className="px-4 py-2 text-center bg-orange-50/50"
        style={{ borderTop: '4px solid #cff916' }} // Borde superior Naranja
      >
        <div className="flex items-center justify-center gap-2">
          <Icon name="Truck" size={14} className="text-orange-600" />
          <span className="text-[10px] font-black text-orange-700 uppercase tracking-widest">
            Procesos Externos
          </span>
        </div>
      </th>
    )}
  </tr>

  {/* FILA 2: NOMBRES DE PROCESOS */}
  <tr className="bg-white border-b border-border">
    {procesosOrdenados.map((proc) => {
      const isExterno = proc.tipo === 'Externo';
      return (
        <th
          key={proc.id}
          className={`px-4 py-4 text-left border-r border-border last:border-r-0 ${
            isExterno ? 'bg-orange-50/20' : 'bg-blue-50/10'
          }`}
          style={{ minWidth: '160px', width: `${100 / procesosOrdenados.length}%` }}
        >
          <span className={`text-[11px] font-bold leading-tight uppercase ${
            isExterno ? 'text-orange-800' : 'text-blue-900'
          }`}>
            {proc.nombre}
          </span>
          
          {matrixData?.[proc.id]?.length > 0 && (
            <div className="mt-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                isExterno 
                  ? 'bg-orange-100 text-orange-700 border-orange-200' 
                  : 'bg-blue-100 text-blue-700 border-blue-200'
              }`}>
                {matrixData[proc.id].length} lotes
              </span>
            </div>
          )}
        </th>
      );
    })}
  </tr>
</thead>
                    <tbody>
                      <MatrixRow
                        procesos={procesosOrdenados}
                        matrixData={matrixData}
                        navigate={navigate}
                      />
                    </tbody>
                  </table>
                </div>

                {/* Empty state */}
                {filteredLotes?.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 border-t border-border">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <Icon name="Inbox" size={22} color="var(--color-text-secondary)" strokeWidth={1.5} />
                    </div>
                    <p className="text-sm text-text-secondary">
                      {hasActiveFilters ? 'No hay lotes que coincidan con los filtros' : 'No hay lotes activos en proceso'}
                    </p>
                  </div>
                )}
              </div>

              {/* Summary footer */}
              {filteredLotes?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-4">
                  {procesos?.filter(p => matrixData?.[p?.id]?.length > 0)?.map(proc => (
                    <div key={proc?.id} className="flex items-center gap-2 text-xs text-text-secondary">
                      <span className="w-2 h-2 rounded-full bg-primary/60 flex-shrink-0" />
                      <span className="font-medium text-foreground">{proc?.nombre}:</span>
                      <span>{matrixData?.[proc?.id]?.length} lote{matrixData?.[proc?.id]?.length !== 1 ? 's' : ''}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// Renders all rows of the matrix body
function MatrixRow({ procesos, matrixData, navigate }) {
  // Find max rows needed
  const maxRows = Math.max(1, ...procesos?.map(p => matrixData?.[p?.id]?.length || 0));

  return Array.from({ length: maxRows })?.map((_, rowIdx) => (
    <tr key={rowIdx} className="border-b border-border/50 last:border-b-0 hover:bg-muted/20 transition-colors">
      {procesos?.map(proc => {
        const lotesInCol = matrixData?.[proc?.id] || [];
        const lote = lotesInCol?.[rowIdx];
        return (
          // <td
          //   key={proc?.id}
          //   className="px-4 py-2.5 border-r border-border/50 last:border-r-0 align-top"
          //   style={{ minWidth: '160px' }}
          // >
          //   {lote ? <LoteChip lote={lote} navigate={navigate} /> : null}
          // </td>
          <td
          key={proc?.id}
          className={`px-4 py-2.5 border-r border-border/50 last:border-r-0 align-top ${
            proc.tipo === 'Externo' ? 'bg-orange-50/20' : '' // <-- Fondo tenue para externos
          }`}
          style={{ minWidth: '160px' }}
        >
          {lote ? <LoteChip lote={lote} navigate={navigate} /> : null}
        </td>
        );
      })}
    </tr>
  ));
}

// Individual lot chip inside a cell
function LoteChip({ lote, navigate }) {
  const prioridad = lote?.prioridad?.clave;
  const isActive = lote?.isActive;

  // Background color based on state: green = active/in-process, yellow = pending
  const bgStyle = isActive
    ? 'bg-green-100 border-green-300' :'bg-yellow-100 border-yellow-300';

  // Priority left border color
  const prioColor = prioridad === 'alta' ?'border-l-2 border-l-red-400'
    : prioridad === 'media' ?'border-l-2 border-l-amber-400' :'border-l-2 border-l-border';

  const handleClick = () => {
    const lotObj = {
      id: lote?.linea_pedido_id,
      lote_id: lote?.lote_id,
      lineaPedidoId: lote?.linea_pedido_id,
      herramientaId: lote?.linea_pedido?.herramienta_id,
      numeroParte: lote?.linea_pedido?.herramienta_cat?.numero_parte || '',
      herramienta: lote?.linea_pedido?.herramienta_cat?.descripcion || '',
      descripcion: lote?.linea_pedido?.herramienta_cat?.descripcion || '',
      cliente: lote?.cliente_nombre || '',
      documentoId: lote?.odc || '',
      cantidad: lote?.linea_pedido?.cantidad || 0,
      prioridad: lote?.linea_pedido?.prioridad?.nombre || 'Media',
      prioridadClave: lote?.linea_pedido?.prioridad?.clave || 'media',
      estado: lote?.linea_pedido?.estatus?.nombre || 'En Espera',
      estatusClave: lote?.linea_pedido?.estatus?.clave || 'en_espera',
    };
    navigate('/operator-mobile-interface', { state: { preselectedLot: lotObj } });
  };

  return (
    <div
      onClick={handleClick}
      className={`rounded-md border px-2.5 py-2 ${bgStyle} ${prioColor} hover:shadow-md transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]`}
      title={`${lote?.lote_id} · ${lote?.cliente_nombre} · ${lote?.odc}${isActive ? ' · EN PROCESO' : ' · PENDIENTE'}`}
    >
      <div className="flex items-center gap-1 mb-0.5">
        <span
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-green-500' : 'bg-yellow-500'}`}
        />
        <p className="text-xs font-semibold text-foreground leading-tight truncate">
          {lote?.lote_id || `Lote-${lote?.id?.slice(0, 6)}`}
        </p>
      </div>
      {lote?.herramienta_numero && (
        <p className="text-xs text-text-secondary truncate mt-0.5">
          {lote?.herramienta_numero}
        </p>
      )}
      {lote?.odc && (
        <p className="text-xs text-text-secondary/70 truncate">
          {lote?.odc}
        </p>
      )}
    </div>
  );
}
