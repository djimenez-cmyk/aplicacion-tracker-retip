import React, { useState, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';

// Helper: generate order number
function generateOrderNumber() {
  const now = new Date();
  const y = now?.getFullYear()?.toString()?.slice(-2);
  const m = String(now?.getMonth() + 1)?.padStart(2, '0');
  const d = String(now?.getDate())?.padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `OE-${y}${m}${d}-${rand}`;
}

// Helper: format seconds to readable time
function formatDuration(seconds) {
  if (!seconds) return '-';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// Simple PDF-like report print
function printReport(orden, proceso, lotes) {
  const win = window.open('', '_blank');
  if (!win) return;
  const rows = lotes?.map(l => `
    <tr>
      <td style="border:1px solid #ccc;padding:6px">${l?.lote_id}</td>
      <td style="border:1px solid #ccc;padding:6px">${l?.numero_parte || '-'}</td>
      <td style="border:1px solid #ccc;padding:6px">${l?.cliente || '-'}</td>
      <td style="border:1px solid #ccc;padding:6px">${l?.cantidad || '-'}</td>
    </tr>`)?.join('');
  win?.document?.write(`
    <html><head><title>Orden de Salida ${orden}</title>
    <style>body{font-family:Arial,sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th{background:#f3f4f6;border:1px solid #ccc;padding:8px;text-align:left}</style>
    </head><body>
    <h2 style="color:#1e40af">Orden de Salida a Proceso Externo</h2>
    <p><strong>Número de Orden:</strong> ${orden}</p>
    <p><strong>Proceso:</strong> ${proceso?.nombre || '-'} ${proceso?.proveedor ? `(${proceso?.proveedor})` : ''}</p>
    <p><strong>Fecha:</strong> ${new Date()?.toLocaleString('es-MX')}</p>
    <p><strong>Total de lotes:</strong> ${lotes?.length}</p>
    <br/>
    <table><thead><tr><th>Lote ID</th><th>Número de Parte</th><th>Cliente</th><th>Cantidad</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <br/><p style="color:#6b7280;font-size:12px">Generado por Neuronize Tracker</p>
    </body></html>`);
  win?.document?.close();
  win?.print();
}

export default function GenerarOrden() {
  const [procesos, setProcesos] = useState([]);
  const [selectedProceso, setSelectedProceso] = useState('');
  const [lotesDisponibles, setLotesDisponibles] = useState([]);
  const [selectedLotes, setSelectedLotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load external processes
  useEffect(() => {
    const fetchProcesos = async () => {
      setLoading(true);
      const { data, error } = await supabase?.from('cat_procesos')?.select('id, nombre, proveedor, descripcion')?.eq('tipo', 'Externo')?.eq('estado', true)?.order('orden');
      if (!error) setProcesos(data || []);
      setLoading(false);
    };
    fetchProcesos();
  }, []);

  // Load lots eligible for selected process
  useEffect(() => {
    if (!selectedProceso) {
      setLotesDisponibles([]);
      setSelectedLotes([]);
      return;
    }
    const fetchLotes = async () => {
      setLoadingLotes(true);
      setError('');
      try {
        // Get all lineas_pedido with their lote_id
        const { data: lineas, error: lineasErr } = await supabase?.from('lineas_pedido')?.select('id, lote_id, numero_parte, herramienta, cantidad, herramienta_id, documentos_cliente(cat_clientes(nombre)) ')
        ?.neq('estatus_id', '64928907-8409-482b-8d0a-e371c8d42ae8')
        ?.not('lote_id', 'is', null); 
        // Filtramos lotes que tienen el estatus terminado 
  
        if (lineasErr) throw lineasErr;
        if (!lineas?.length) { setLotesDisponibles([]); setLoadingLotes(false); return; }

        // For each linea, check if the step BEFORE the external process is completed
        const eligible = [];
        for (const linea of lineas) {
          if (!linea?.herramienta_id) continue;

          // Get the route for this herramienta
          const { data: ruta } = await supabase?.from('herramienta_procesos')?.select('proceso_id, orden, cat_procesos(id, nombre, tipo)')?.eq('herramienta_id', linea?.herramienta_id)?.order('orden');

          if (!ruta?.length) continue;

          // Find the external process position in the route
          const extIdx = ruta?.findIndex(r => r?.proceso_id === selectedProceso);
          if (extIdx === -1) continue; // This herramienta doesn't go through this external process

          // If it's the first step, no previous step needed — just check it hasn't been started
          let prevCompleted = true;
          if (extIdx > 0) {
            const prevProceso = ruta?.[extIdx - 1];
            // Check if previous process has a termino record for this linea
            const { data: terminoRec } = await supabase?.from('operador_registros')?.select('id')?.eq('linea_pedido_id', linea?.id)?.eq('proceso_id', prevProceso?.proceso_id)?.eq('accion', 'termino')?.limit(1);
            prevCompleted = terminoRec?.length > 0;
          }

          if (!prevCompleted) continue;

          // Check the external process hasn't been started already (no inicio record)
          const { data: inicioRec } = await supabase?.from('operador_registros')?.select('id')?.eq('linea_pedido_id', linea?.id)?.eq('proceso_id', selectedProceso)?.eq('accion', 'inicio')?.limit(1);

          if (inicioRec?.length > 0) continue; // Already in external process

          // Calculate accumulated scrap from all previous processes for this linea
          const { data: scrapRecs } = await supabase
            ?.from('operador_registros')
            ?.select('piezas_scrap')
            ?.eq('linea_pedido_id', linea?.id);

          const scrapAcumulado = scrapRecs?.reduce((sum, r) => sum + (r?.piezas_scrap || 0), 0) || 0;
          const cantidadAjustada = (linea?.cantidad || 0) - scrapAcumulado;

          eligible?.push({
            linea_pedido_id: linea?.id,
            lote_id: linea?.lote_id,
            numero_parte: linea?.numero_parte,
            herramienta: linea?.herramienta,
            cantidad: cantidadAjustada,
            cantidad_planeada: linea?.cantidad,
            scrap_acumulado: scrapAcumulado,
            //cliente: loteInfo?.[0]?.cliente || '-',
            cliente: linea?.documentos_cliente?.cat_clientes?.nombre,
          });
        }

        setLotesDisponibles(eligible);
        setSelectedLotes([]);
      } catch (e) {
        setError('Error al cargar lotes: ' + e?.message);
      }
      setLoadingLotes(false);
    };
    fetchLotes();
  }, [selectedProceso]);

  const toggleLote = (loteId) => {
    setSelectedLotes(prev =>
      prev?.includes(loteId) ? prev?.filter(l => l !== loteId) : [...prev, loteId]
    );
  };

  const toggleAll = () => {
    if (selectedLotes?.length === lotesDisponibles?.length) {
      setSelectedLotes([]);
    } else {
      setSelectedLotes(lotesDisponibles?.map(l => l?.lote_id));
    }
  };

  const handleGuardar = async () => {
    if (!selectedProceso || selectedLotes?.length === 0) {
      setError('Selecciona un proceso y al menos un lote.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const numeroOrden = generateOrderNumber();
      const proceso = procesos?.find(p => p?.id === selectedProceso);

      // 1. Create orden_externa
      const { data: orden, error: ordenErr } = await supabase?.from('ordenes_externas')?.insert({ numero_orden: numeroOrden, proceso_id: selectedProceso, estado: 'abierta' })?.select()?.single();
      if (ordenErr) throw ordenErr;

      // 2. Get selected lote details
      const lotesSeleccionados = lotesDisponibles?.filter(l => selectedLotes?.includes(l?.lote_id));

      // 3. Insert ordenes_externas_lotes
      const lotesInsert = lotesSeleccionados?.map(l => ({
        orden_id: orden?.id,
        lote_id: l?.lote_id,
        linea_pedido_id: l?.linea_pedido_id,
      }));
      const { error: lotesErr } = await supabase?.from('ordenes_externas_lotes')?.insert(lotesInsert);
      if (lotesErr) throw lotesErr;

      // 4. Create operador_registros inicio for each lote
      const registros = lotesSeleccionados?.map(l => ({
        linea_pedido_id: l?.linea_pedido_id,
        lote_id: l?.lote_id,
        proceso_id: selectedProceso,
        accion: 'inicio',
        comentarios: `Orden externa ${numeroOrden}`,
      }));
      const { error: regErr } = await supabase?.from('operador_registros')?.insert(registros);
      if (regErr) throw regErr;

      // 5. Print report
      printReport(numeroOrden, proceso, lotesSeleccionados);

      setSuccess(`Orden ${numeroOrden} generada con ${lotesSeleccionados?.length} lote(s). Reporte impreso.`);
      setSelectedProceso('');
      setSelectedLotes([]);
      setLotesDisponibles([]);
    } catch (e) {
      setError('Error al guardar: ' + e?.message);
    }
    setSaving(false);
  };

  const procesoSeleccionado = procesos?.find(p => p?.id === selectedProceso);

  return (
    <div className="space-y-6">
      {/* Process selector */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
          <Icon name="GitBranch" size={18} color="currentColor" strokeWidth={2} />
          1. Seleccionar Proceso Externo
        </h2>
        {loading ? (
          <div className="flex items-center gap-2 text-text-secondary text-sm">
            <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
            Cargando procesos...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {procesos?.map(p => (
              <button
                key={p?.id}
                onClick={() => setSelectedProceso(p?.id)}
                className={`text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  selectedProceso === p?.id
                    ? 'border-primary bg-primary/5' :'border-border hover:border-primary/40 bg-background'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm text-foreground">{p?.nombre}</p>
                    {p?.proveedor && <p className="text-xs text-text-secondary mt-0.5">{p?.proveedor}</p>}
                  </div>
                  {selectedProceso === p?.id && (
                    <Icon name="CheckCircle2" size={18} color="var(--color-primary)" strokeWidth={2} />
                  )}
                </div>
              </button>
            ))}
            {procesos?.length === 0 && (
              <p className="text-sm text-text-secondary col-span-3">No hay procesos externos activos.</p>
            )}
          </div>
        )}
      </div>
      {/* Lot selector */}
      {selectedProceso && (
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Icon name="Layers" size={18} color="currentColor" strokeWidth={2} />
              2. Seleccionar Lotes
              {procesoSeleccionado && (
                <span className="text-xs font-normal text-text-secondary ml-1">
                  — {procesoSeleccionado?.nombre}
                </span>
              )}
            </h2>
            {lotesDisponibles?.length > 0 && (
              <button
                onClick={toggleAll}
                className="text-xs text-primary hover:underline"
              >
                {selectedLotes?.length === lotesDisponibles?.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
              </button>
            )}
          </div>

          {loadingLotes ? (
            <div className="flex items-center gap-2 text-text-secondary text-sm">
              <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
              Buscando lotes elegibles...
            </div>
          ) : lotesDisponibles?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Icon name="PackageSearch" size={36} color="#94a3b8" strokeWidth={1.5} />
              <p className="text-sm text-text-secondary mt-2">No hay lotes disponibles para este proceso.</p>
              <p className="text-xs text-text-secondary mt-1">El paso anterior debe estar completado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-text-secondary font-medium w-10">
                      <input
                        type="checkbox"
                        checked={selectedLotes?.length === lotesDisponibles?.length && lotesDisponibles?.length > 0}
                        onChange={toggleAll}
                        className="rounded"
                      />
                    </th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Lote ID</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Número de Parte</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Cliente</th>
                    <th className="text-left py-2 px-3 text-text-secondary font-medium">Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {lotesDisponibles?.map(lote => (
                    <tr
                      key={lote?.lote_id}
                      onClick={() => toggleLote(lote?.lote_id)}
                      className={`border-b border-border/50 cursor-pointer transition-colors ${
                        selectedLotes?.includes(lote?.lote_id) ? 'bg-primary/5' : 'hover:bg-muted/50'
                      }`}
                    >
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          checked={selectedLotes?.includes(lote?.lote_id)}
                          onChange={() => toggleLote(lote?.lote_id)}
                          onClick={e => e?.stopPropagation()}
                          className="rounded"
                        />
                      </td>
                      <td className="py-2 px-3 font-mono text-xs font-medium text-foreground">{lote?.lote_id}</td>
                      <td className="py-2 px-3 text-foreground">{lote?.numero_parte}</td>
                      <td className="py-2 px-3 text-text-secondary">{lote?.cliente}</td>
                      <td className="py-2 px-3 text-text-secondary">
                        <span className="font-medium text-foreground">{lote?.cantidad}</span>
                        {lote?.scrap_acumulado > 0 && (
                          <span className="ml-1.5 text-xs text-destructive" title={`Cantidad planeada: ${lote?.cantidad_planeada} — Scrap acumulado: ${lote?.scrap_acumulado}`}>
                            (-{lote?.scrap_acumulado} scrap)
                          </span>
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
      {/* Action */}
      {selectedProceso && (
        <div className="flex items-center justify-between bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-text-secondary">
            {selectedLotes?.length > 0
              ? <span className="text-foreground font-medium">{selectedLotes?.length} lote(s) seleccionado(s)</span>
              : 'Selecciona al menos un lote para continuar'}
          </div>
          <button
            onClick={handleGuardar}
            disabled={saving || selectedLotes?.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (
              <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
            ) : (
              <Icon name="FileOutput" size={16} color="currentColor" strokeWidth={2} />
            )}
            {saving ? 'Guardando...' : 'Generar Orden y Reporte'}
          </button>
        </div>
      )}
    </div>
  );
}
