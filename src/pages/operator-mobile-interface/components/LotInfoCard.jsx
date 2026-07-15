import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';

const PRIORITY_CONFIG = {
  'Alta': { color: 'text-red-600', bg: 'bg-red-100', icon: 'Flame' },
  'Media': { color: 'text-amber-600', bg: 'bg-amber-100', icon: 'Minus' },
  'Baja': { color: 'text-green-600', bg: 'bg-green-100', icon: 'ArrowDown' },
};

const ESTADO_CONFIG = {
  'En Progreso': { color: 'text-blue-700', bg: 'bg-blue-100', dot: 'bg-blue-500' },
  'En Espera': { color: 'text-yellow-700', bg: 'bg-yellow-100', dot: 'bg-yellow-500' },
  'Completado': { color: 'text-green-700', bg: 'bg-green-100', dot: 'bg-green-500' },
  'Cancelado': { color: 'text-red-700', bg: 'bg-red-100', dot: 'bg-red-500' },
};

const PROCESS_ICONS = {
  'inspeccion': 'Search',
  'inspección': 'Search',
  'marcado': 'Tag',
  'lavado': 'Droplets',
  'limpieza': 'Droplets',
  'afilado': 'Zap',
  'honeado': 'Circle',
  'pulido': 'Sparkles',
  'recubrimiento': 'Layers',
  'empaque': 'Package',
  'etiqueta': 'Package',
  'entrega': 'Truck',
  'dimensional': 'Ruler',
};

function getProcessIcon(nombre) {
  if (!nombre) return 'Settings';
  const lower = nombre?.toLowerCase();
  for (const [key, icon] of Object.entries(PROCESS_ICONS)) {
    if (lower?.includes(key)) return icon;
  }
  return 'Settings';
}

export default function LotInfoCard({ lot,refreshKey }) {
  //console.log(lot);
  const [processos, setProcesos] = useState([]);
  const [loadingProcesos, setLoadingProcesos] = useState(false);
  const [piezasInfo, setPiezasInfo] = useState(null);
  const [loadingPiezas, setLoadingPiezas] = useState(false);

  useEffect(() => {
    if (lot?.herramientaId) {
      fetchProcesos(lot?.herramientaId);
    } else {
      setProcesos([]);
    }
  }, [lot?.herramientaId]);

  useEffect(() => {
    if (lot?.herramientaId && lot?.lineaPedidoId) {
      fetchPiezasInfo(lot?.herramientaId, lot?.lineaPedidoId, lot?.cantidad || 0);
    } else {
      setPiezasInfo(null);
    }
  }, [lot?.herramientaId, lot?.lineaPedidoId, lot?.cantidad,refreshKey]);

  const fetchProcesos = async (herramientaId) => {
    setLoadingProcesos(true);
    try {
      const { data, error } = await supabase?.from('herramienta_procesos')?.select('orden, cat_procesos:proceso_id ( id, nombre, tipo )')?.eq('herramienta_id', herramientaId)?.order('orden', { ascending: true });
      if (!error && data) {
        setProcesos(data?.map(r => ({ ...r?.cat_procesos, orden: r?.orden })));
      }
    } catch (_) {
      // silent
    } finally {
      setLoadingProcesos(false);
    }
  };

  const fetchPiezasInfo = async (herramientaId, lineaPedidoId, lotCantidad) => {
    setLoadingPiezas(true);
    try {
      // Fetch ordered process route
      const { data: routeData, error: routeError } = await supabase
        ?.from('herramienta_procesos')
        ?.select('orden, cat_procesos:proceso_id ( id, nombre, tipo )')
        ?.eq('herramienta_id', herramientaId)
        ?.order('orden', { ascending: true });

      if (routeError || !routeData) return;

      const route = routeData?.map(r => ({ ...r?.cat_procesos, orden: r?.orden }));

      // Fetch termino records for this linea_pedido
      const { data: registros } = await supabase
        ?.from('operador_registros')
        ?.select('proceso_id, accion, piezas_buenas, piezas_scrap')
        ?.eq('linea_pedido_id', lineaPedidoId)
        ?.in('accion', ['termino']);

      // Build termino map: proceso_id -> { piezasBuenas, piezasScrap }
      const terminoMap = {};
      registros?.forEach(r => {
        if (!terminoMap?.[r?.proceso_id]) {
          terminoMap[r?.proceso_id] = { piezasBuenas: 0, piezasScrap: 0 };
        }
        terminoMap[r?.proceso_id].piezasBuenas += r?.piezas_buenas || 0;
        terminoMap[r?.proceso_id].piezasScrap += r?.piezas_scrap || 0;
      });

      // Compute totals
      let totalBuenas = 0;
      let totalScrap = 0;
      registros?.forEach(r => {
        totalBuenas += r?.piezas_buenas || 0;
        totalScrap += r?.piezas_scrap || 0;
      });

      totalBuenas = lotCantidad - totalScrap;

      // Find current (next eligible) process and its pending pieces
      let currentProcessName = null;
      let pendingPiezas = 0;
      let expectedForCurrent = 0;

      for (let i = 0; i < route?.length; i++) {
        const proc = route?.[i];
        if (proc?.tipo === 'Externo') continue;

        // Expected pieces for this process
        const expected = i === 0
          ? lotCantidad
          : (terminoMap?.[route?.[i - 1]?.id]?.piezasBuenas || lotCantidad);

        const alreadyBuenas = terminoMap?.[proc?.id]?.piezasBuenas || 0;
        const alreadyScrap = terminoMap?.[proc?.id]?.piezasScrap || 0;
        const alreadyTotal = alreadyBuenas + alreadyScrap;
        const isFullyDone = alreadyTotal >= expected && alreadyTotal > 0;

        if (!isFullyDone) {
          // Check if previous process is fully done (or first process)
          const prevProc = i > 0 ? route?.[i - 1] : null;
          let prevFullyDone = true;
          if (prevProc) {
            const prevExpected = i === 1
              ? lotCantidad
              : (terminoMap?.[route?.[i - 2]?.id]?.piezasBuenas || lotCantidad);
            const prevBuenas = terminoMap?.[prevProc?.id]?.piezasBuenas || 0;
            const prevScrap = terminoMap?.[prevProc?.id]?.piezasScrap || 0;
            prevFullyDone = (prevBuenas + prevScrap) >= prevExpected && (prevBuenas + prevScrap) > 0;
          }

          if (prevFullyDone) {
            currentProcessName = proc?.nombre;
            expectedForCurrent = expected;
            pendingPiezas = expected - alreadyTotal;
            break;
          }
        }
      }

      setPiezasInfo({
        planeadas: lotCantidad,
        buenasTotal: totalBuenas,
        scrapTotal: totalScrap,
        currentProcessName,
        pendingPiezas: pendingPiezas > 0 ? pendingPiezas : 0,
        expectedForCurrent,
      });
    } catch (_) {
      // silent
    } finally {
      setLoadingPiezas(false);
    }
  };

  if (!lot) return null;

  const priority = PRIORITY_CONFIG?.[lot?.prioridad] || PRIORITY_CONFIG?.['Media'];
  const estado = ESTADO_CONFIG?.[lot?.estado] || ESTADO_CONFIG?.['En Espera'];

  const infoItems = [
    { label: 'Número de Parte', value: lot?.numeroParte, icon: 'Tag', mono: true },
    { label: 'Herramienta', value: lot?.herramienta, icon: 'Wrench', mono: false },
    { label: 'Cliente', value: lot?.cliente, icon: 'Building2', mono: false },
    { label: 'Cantidad', value: `${lot?.cantidad} pzas`, icon: 'Package', mono: true },
  ];

  return (
    <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden shadow-md">
      {/* Header */}
      <div className="bg-[var(--color-primary)] px-4 py-3 md:px-6 md:py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-caption text-xs text-white/70 mb-1">ID de Lote</p>
            <p className="font-data text-lg md:text-xl font-medium text-white truncate">{lot?.lote_id}</p>
            {lot?.documentoId && (
              <p className="font-caption text-xs text-white/60 mt-0.5">ODC: {lot?.documentoId}</p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${priority?.bg} ${priority?.color}`}>
              <Icon name={priority?.icon} size={12} color="currentColor" strokeWidth={2.5} />
              {lot?.prioridad}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${estado?.bg} ${estado?.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${estado?.dot}`} />
              {lot?.estado}
            </span>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
        {infoItems?.map((item) => (
          <div key={item?.label} className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--color-muted)] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Icon name={item?.icon} size={16} color="var(--color-primary)" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="font-caption text-xs text-[var(--color-text-secondary)] mb-0.5">{item?.label}</p>
              <p className={`text-sm md:text-base font-medium text-[var(--color-text-primary)] truncate ${item?.mono ? 'font-data' : 'font-body'}`}>
                {item?.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Piezas Pendientes */}
      <div className="px-4 pb-4 md:px-6">
        <div className={`rounded-xl p-3 border ${
          piezasInfo?.pendingPiezas > 0
            ? 'bg-amber-50 border-amber-200' :'bg-[var(--color-muted)] border-transparent'
        }`}>
          <p className="font-caption text-xs font-medium mb-2.5 flex items-center gap-1.5 text-[var(--color-text-secondary)]">
            <Icon name="ClipboardList" size={12} color="currentColor" strokeWidth={2} />
            Piezas del Lote
          </p>
          {loadingPiezas ? (
            <div className="flex items-center gap-2">
              <Icon name="Loader" size={14} color="var(--color-text-secondary)" strokeWidth={2} className="animate-spin" />
              <span className="font-caption text-xs text-[var(--color-text-secondary)]">Calculando...</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {/* Planeadas 
              <div className="flex flex-col items-center bg-[var(--color-card)] rounded-lg py-2 px-1 border border-[var(--color-border)]">
                <span className="font-data text-lg font-bold text-[var(--color-text-primary)]">
                  {piezasInfo?.planeadas ?? lot?.cantidad ?? '—'}
                </span>
                <span className="font-caption text-[10px] text-[var(--color-text-secondary)] text-center leading-tight mt-0.5">Planeadas</span>
              </div>
              */}
              {/* Buenas registradas */}
              <div className="flex flex-col items-center bg-[var(--color-card)] rounded-lg py-2 px-1 border border-[var(--color-border)]">
                <span className="font-data text-lg font-bold text-green-600">
                  {piezasInfo?.buenasTotal ?? '0'}
                </span>
                <span className="font-caption text-[10px] text-[var(--color-text-secondary)] text-center leading-tight mt-0.5">Buenas</span>
              </div>
              {/* Procesadas */}
              <div className="flex flex-col items-center bg-[var(--color-card)] rounded-lg py-2 px-1 border border-[var(--color-border)]">
                <span className="font-data text-lg font-bold text-[var(--color-text-primary)]">
                  {(piezasInfo?.buenasTotal ?? 0) - (piezasInfo?.pendingPiezas ?? 0)}
                </span>
                <span className="font-caption text-[10px] text-[var(--color-text-secondary)] text-center leading-tight mt-0.5">Piezas Procesadas</span>
              </div>
              {/* Pendientes */}
              <div className={`flex flex-col items-center rounded-lg py-2 px-1 border ${
                piezasInfo?.pendingPiezas > 0
                  ? 'bg-amber-100 border-amber-300' :'bg-[var(--color-card)] border-[var(--color-border)]'
              }`}>
                <span className={`font-data text-lg font-bold ${
                  piezasInfo?.pendingPiezas > 0 ? 'text-amber-700' : 'text-[var(--color-text-primary)]'
                }`}>
                  {piezasInfo?.pendingPiezas ?? '0'}
                </span>
                <span className="font-caption text-[10px] text-[var(--color-text-secondary)] text-center leading-tight mt-0.5">Pendientes de pasar por proceso</span>
              </div>
            </div>
          )}

          {/* Scrap total row */}
          {!loadingPiezas && piezasInfo?.scrapTotal > 0 && (
            <div className="mt-2 flex items-center justify-between bg-[var(--color-card)] rounded-lg px-3 py-1.5 border border-[var(--color-border)]">
              <div className="flex items-center gap-1.5">
                <Icon name="AlertTriangle" size={12} color="#dc2626" strokeWidth={2} />
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">Scrap acumulado</span>
              </div>
              <span className="font-data text-sm font-bold text-red-600">{piezasInfo?.scrapTotal} pzas</span>
            </div>
          )}

          {/* Pending process label */}
          {!loadingPiezas && piezasInfo?.pendingPiezas > 0 && piezasInfo?.currentProcessName && (
            <div className="mt-2 flex items-center gap-1.5 bg-amber-100 rounded-lg px-3 py-1.5 border border-amber-300">
              <Icon name="Clock" size={12} color="#b45309" strokeWidth={2} />
              <span className="font-caption text-xs text-amber-800">
                <span className="font-medium">{piezasInfo?.pendingPiezas} pzas pendientes</span>
                {' '}en <span className="font-medium">{piezasInfo?.currentProcessName}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Process Route */}
      <div className="px-4 pb-4 md:px-6 md:pb-5">
        <div className="bg-[var(--color-muted)] rounded-xl p-3">
          <p className="font-caption text-xs text-[var(--color-text-secondary)] font-medium mb-2 flex items-center gap-1.5">
            <Icon name="Route" size={12} color="currentColor" strokeWidth={2} />
            Ruta de Proceso
          </p>
          {loadingProcesos ? (
            <div className="flex items-center gap-2">
              <Icon name="Loader" size={14} color="var(--color-text-secondary)" strokeWidth={2} className="animate-spin" />
              <span className="font-caption text-xs text-[var(--color-text-secondary)]">Cargando ruta...</span>
            </div>
          ) : processos?.length === 0 ? (
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">Sin ruta asignada</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {processos?.map((proc, idx) => (
                <div key={proc?.id || idx} className="flex items-center gap-1">
                  <div className="flex items-center gap-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-2 py-1">
                    <Icon name={getProcessIcon(proc?.nombre)} size={11} color="var(--color-primary)" strokeWidth={2} />
                    <span className="font-caption text-[10px] text-[var(--color-text-primary)]">{proc?.nombre}</span>
                    {proc?.tipo === 'Externo' && (
                      <span className="font-caption text-[9px] text-amber-600 bg-amber-50 px-1 rounded">Ext</span>
                    )}
                  </div>
                  {idx < processos?.length - 1 && (
                    <Icon name="ChevronRight" size={10} color="var(--color-text-secondary)" strokeWidth={2} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}