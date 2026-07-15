import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '-';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function calcDuration(startIso) {
  if (!startIso) return null;
  const start = new Date(startIso);
  const now = new Date();
  return Math.floor((now - start) / 1000);
}

export default function Recepcion() {
  const [ordenes, setOrdenes] = useState([]);
  const [selectedOrden, setSelectedOrden] = useState(null);
  const [ordenDetalle, setOrdenDetalle] = useState(null);
  const [loadingOrdenes, setLoadingOrdenes] = useState(false);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load open ordenes
  useEffect(() => {
    const fetchOrdenes = async () => {
      setLoadingOrdenes(true);
      const { data, error } = await supabase?.from('ordenes_externas')?.select('id, numero_orden, estado, proceso_id, created_at, cat_procesos(nombre, proveedor)')?.eq('estado', 'abierta')?.order('created_at', { ascending: false });
      if (!error) setOrdenes(data || []);
      setLoadingOrdenes(false);
    };
    fetchOrdenes();
  }, [success]);

  // Load detail when orden selected
  useEffect(() => {
    if (!selectedOrden) { setOrdenDetalle(null); return; }
    const fetchDetalle = async () => {
      setLoadingDetalle(true);
      setError('');
      try {
        const { data: lotes, error: lotesErr } = await supabase?.from('ordenes_externas_lotes')?.select('id, lote_id, linea_pedido_id, created_at')?.eq('orden_id', selectedOrden?.id);
        if (lotesErr) throw lotesErr;

        // Enrich each lote with linea_pedido info and operador_registros inicio
        const enriched = await Promise.all((lotes || [])?.map(async (lote) => {
          let lineaInfo = {};
          if (lote?.linea_pedido_id) {
            const { data: linea } = await supabase?.from('lineas_pedido')?.select('id,numero_parte, herramienta, cantidad')?.eq('id', lote?.linea_pedido_id)?.single();
            lineaInfo = linea || {};
          }

          // Get accumulated scrap for this lote + proceso
          const { data: scrapRecs } = await supabase
            ?.from('operador_registros')
            ?.select('piezas_scrap')
            ?.eq('linea_pedido_id', lote?.linea_pedido_id)
            //?.eq('proceso_id', selectedOrden?.proceso_id);

          //console.log(scrapRecs);

          const totalScrap = (scrapRecs || [])?.reduce((acc, r) => acc + (r?.piezas_scrap || 0), 0);
          const cantidadPlaneada = (lineaInfo?.cantidad || 0) - totalScrap;
          const cantidadBuenas = Math.max(0, cantidadPlaneada - totalScrap);

          // Get inicio record for this lote + proceso
          const { data: inicioRec } = await supabase?.from('operador_registros')?.select('id, created_at')?.eq('lote_id', lote?.lote_id)?.eq('proceso_id', selectedOrden?.proceso_id)?.eq('accion', 'inicio')?.order('created_at', { ascending: false })?.limit(1);

          const inicio = inicioRec?.[0] || null;
          const duracionActual = inicio ? calcDuration(inicio?.created_at) : null;

          return {
            ...lote,
            numero_parte: lineaInfo?.numero_parte || '-',
            herramienta: lineaInfo?.herramienta || '-',
            cantidad: cantidadPlaneada,
            total_scrap: totalScrap,
            cantidad_buenas: cantidadBuenas,
            inicio_id: inicio?.id || null,
            inicio_at: inicio?.created_at || null,
            duracion_actual: duracionActual,
          };
        }));

        setOrdenDetalle(enriched);
      } catch (e) {
        setError('Error al cargar detalle: ' + e?.message);
      }
      setLoadingDetalle(false);
    };
    fetchDetalle();
  }, [selectedOrden]);

  const handleConfirmarRecepcion = async () => {
    if (!selectedOrden || !ordenDetalle?.length) return;
    setConfirming(true);
    setError('');
    setSuccess('');
    try {
      const now = new Date();

      // For each lote, create termino record with duration
      const registros = ordenDetalle?.filter(l => l?.inicio_id)?.map(l => {
          const duracion = l?.inicio_at
            ? Math.floor((now - new Date(l.inicio_at)) / 1000)
            : null;
          return {
            linea_pedido_id: l?.linea_pedido_id,
            lote_id: l?.lote_id,
            proceso_id: selectedOrden?.proceso_id,
            accion: 'termino',
            duracion_segundos: duracion,
            piezas_buenas: l?.cantidad ?? null,
            comentarios: `Recepción orden ${selectedOrden?.numero_orden}`,
          };
        });

      if (registros?.length > 0) {
        const { error: regErr } = await supabase?.from('operador_registros')?.insert(registros);
        if (regErr) throw regErr;
      }

      // Update orden estado to 'recibida'
      const { error: ordenErr } = await supabase?.from('ordenes_externas')?.update({ estado: 'recibida', updated_at: now?.toISOString() })?.eq('id', selectedOrden?.id);
      if (ordenErr) throw ordenErr;

      // Check each linea_pedido: if ALL route processes are now completed, mark as 'completado'
      const lineaPedidoIds = [...new Set(ordenDetalle?.map(l => l?.linea_pedido_id)?.filter(Boolean))];
      for (const lineaPedidoId of lineaPedidoIds) {
        // Get the herramienta_id for this linea_pedido
        const { data: lineaData } = await supabase?.from('lineas_pedido')?.select('herramienta_id')?.eq('id', lineaPedidoId)?.single();
        const herramientaId = lineaData?.herramienta_id;
        if (!herramientaId) continue;

        // Fetch full route for this tool
        const { data: routeData } = await supabase
          ?.from('herramienta_procesos')
          ?.select('proceso_id')
          ?.eq('herramienta_id', herramientaId);

        // Fetch all termino records for this linea_pedido
        const { data: terminoRegistros } = await supabase
          ?.from('operador_registros')
          ?.select('proceso_id')
          ?.eq('linea_pedido_id', lineaPedidoId)
          ?.eq('accion', 'termino');

        const completedIds = new Set(terminoRegistros?.map(r => r?.proceso_id) || []);
        const allDone = routeData?.every(r => completedIds?.has(r?.proceso_id));

        if (allDone) {
          const { data: estatusData } = await supabase?.from('cat_estatus')?.select('id')?.eq('clave', 'completado')?.single();
          if (estatusData?.id) {
            await supabase?.from('lineas_pedido')?.update({ estatus_id: estatusData?.id })?.eq('id', lineaPedidoId);
          }
        }
      }

      setSuccess(`Recepción confirmada para orden ${selectedOrden?.numero_orden}. ${registros?.length} registro(s) de término creados.`);
      setSelectedOrden(null);
      setOrdenDetalle(null);
    } catch (e) {
      setError('Error al confirmar recepción: ' + e?.message);
    }
    setConfirming(false);
  };

  return (
    <div className="space-y-6">
      {/* Orden selector */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="FileSearch" size={18} color="currentColor" strokeWidth={2} />
          1. Seleccionar Orden de Salida
        </h2>
        {loadingOrdenes ? (
          <div className="flex items-center gap-2 text-text-secondary text-sm">
            <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
            Cargando órdenes...
          </div>
        ) : ordenes?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Icon name="Inbox" size={36} color="#94a3b8" strokeWidth={1.5} />
            <p className="text-sm text-text-secondary mt-2">No hay órdenes abiertas pendientes de recepción.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ordenes?.map(orden => (
              <button
                key={orden?.id}
                onClick={() => setSelectedOrden(orden)}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  selectedOrden?.id === orden?.id
                    ? 'border-primary bg-primary/5' :'border-border hover:border-primary/40 bg-background'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-foreground font-mono">{orden?.numero_orden}</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {orden?.cat_procesos?.nombre || 'Proceso externo'}
                      {orden?.cat_procesos?.proveedor ? ` — ${orden?.cat_procesos?.proveedor}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-text-secondary">
                      {new Date(orden.created_at)?.toLocaleDateString('es-MX')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                      Abierta
                    </span>
                    {selectedOrden?.id === orden?.id && (
                      <Icon name="CheckCircle2" size={18} color="var(--color-primary)" strokeWidth={2} />
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Detail */}
      {selectedOrden && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <Icon name="List" size={18} color="currentColor" strokeWidth={2} />
            2. Detalle de Lotes — {selectedOrden?.numero_orden}
          </h2>
          {loadingDetalle ? (
            <div className="flex items-center gap-2 text-text-secondary text-sm">
              <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
              Cargando detalle...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Lote ID</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Número de Parte</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Cantidad Planeada</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Inicio</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Tiempo Transcurrido</th>
                  </tr>
                </thead>
                <tbody>
                  {(ordenDetalle || [])?.map(lote => (
                    <tr key={lote?.id} className="border-b border-border/50">
                      <td className="py-2 px-3 font-mono text-xs font-medium text-foreground">{lote?.lote_id}</td>
                      <td className="py-2 px-3 text-foreground">{lote?.numero_parte}</td>
                      <td className="py-2 px-3 text-text-secondary">{lote?.cantidad}</td>
                      <td className="py-2 px-3 text-text-secondary text-xs">
                        {lote?.inicio_at ? new Date(lote.inicio_at)?.toLocaleString('es-MX') : '-'}
                      </td>
                      <td className="py-2 px-3">
                        {lote?.duracion_actual !== null ? (
                          <span className="flex items-center gap-1 text-amber-600 font-medium text-xs">
                            <Icon name="Clock" size={13} color="currentColor" strokeWidth={2} />
                            {formatDuration(lote?.duracion_actual)}
                          </span>
                        ) : (
                          <span className="text-text-secondary text-xs">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Feedback */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
          <Icon name="AlertCircle" size={16} color="currentColor" strokeWidth={2} />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 bg-success/10 border border-success/20 rounded-lg text-success text-sm">
          <Icon name="CheckCircle2" size={16} color="currentColor" strokeWidth={2} />
          {success}
        </div>
      )}
      {/* Confirm action */}
      {selectedOrden && ordenDetalle && !loadingDetalle && (
        <div className="flex items-center justify-between bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-text-secondary">
            <span className="text-foreground font-medium">{ordenDetalle?.length} lote(s)</span> en esta orden
          </div>
          <button
            onClick={handleConfirmarRecepcion}
            disabled={confirming}
            className="flex items-center gap-2 px-5 py-2.5 bg-success text-white rounded-lg text-sm font-medium hover:bg-success/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {confirming ? (
              <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
            ) : (
              <Icon name="PackageCheck" size={16} color="currentColor" strokeWidth={2} />
            )}
            {confirming ? 'Confirmando...' : 'Confirmar Recepción'}
          </button>
        </div>
      )}
    </div>
  );
}
