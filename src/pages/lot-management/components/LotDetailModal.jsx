import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { StatusBadge, PriorityBadge } from './StatusBadge';
import ProcessRouteSteps from './ProcessRouteSteps';
import { supabase } from 'lib/supabase';

const LOCATION_OPTIONS = ['Afilado', 'Inspección', 'Recubrimiento', 'Inspección Final', 'Almacén', 'Maquila Externa'];
const PRIORITY_OPTIONS = [{ value: 'alta', label: 'Alta' }, { value: 'media', label: 'Media' }, { value: 'baja', label: 'Baja' }];

function formatElapsed(seconds) {
  if (!seconds && seconds !== 0) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function LotDetailModal({ lot, onClose, onUpdate }) {
  const [activeTab, setActiveTab] = useState('info');
  const [editPriority, setEditPriority] = useState(false);
  const [editLocation, setEditLocation] = useState(false);
  const [editRoute, setEditRoute] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState(lot?.prioridad || 'media');
  const [selectedLocation, setSelectedLocation] = useState(lot?.ubicacionActual);
  const [confirmAction, setConfirmAction] = useState(null);
  const [enrichedSteps, setEnrichedSteps] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    if (!lot) return;
    const fetchRouteAndRegistros = async () => {
      setLoadingRoute(true);
      try {
        // Fetch process route for this tool
        let routeSteps = [];
        if (lot?.herramienta_id) {
          const { data: routeData } = await supabase?.from('cat_herramientas_procesos')?.select(`orden, proceso:cat_procesos(id, nombre, tipo)`)?.eq('herramienta_id', lot?.herramienta_id)?.order('orden', { ascending: true });
          if (routeData && routeData?.length > 0) {
            routeSteps = routeData?.map(r => ({
              id: r?.proceso?.id,
              label: r?.proceso?.nombre,
              tipo: r?.proceso?.tipo,
              orden: r?.orden,
              status: 'pendiente',
              elapsedTime: null,
            }));
          }
        }

        // Fetch operador_registros for this lot (all actions including scrap)
        const loteId = lot?.idLote || lot?.lote_id;
        const { data: registros } = await supabase
          ?.from('operador_registros')
          ?.select('proceso_id, accion, created_at, duracion_segundos, piezas_buenas, piezas_scrap, user_id')
          ?.eq('lote_id', loteId)
          ?.order('created_at', { ascending: true });

        // Collect unique user_ids to fetch names
        const userIds = [...new Set((registros || [])?.filter(r => r?.user_id)?.map(r => r?.user_id))];
        let userMap = {};
        if (userIds?.length > 0) {
          const { data: usuarios } = await supabase
            ?.from('cat_usuarios')
            ?.select('id, nombre, email')
            ?.in('id', userIds);
          (usuarios || [])?.forEach(u => { userMap[u?.id] = u?.nombre || u?.email; });
        }

        // Build a map: proceso_id -> { inicio, termino, duracion_segundos, piezasBuenas, piezasScrap, operarioNombre }
        const registroMap = {};
        (registros || [])?.forEach(reg => {
          if (!registroMap?.[reg?.proceso_id]) registroMap[reg.proceso_id] = { piezasBuenas: 0, piezasScrap: 0, operarioNombre: null };
          if (reg?.accion === 'inicio') registroMap[reg.proceso_id].inicio = reg?.created_at;
          if (reg?.accion === 'termino') {
            registroMap[reg.proceso_id].termino = reg?.created_at;
            if (reg?.duracion_segundos) registroMap[reg.proceso_id].duracion_segundos = reg?.duracion_segundos;
            // Accumulate piezas_buenas and piezas_scrap across multiple termino records (pending pieces flow)
            registroMap[reg.proceso_id].piezasBuenas = (registroMap?.[reg?.proceso_id]?.piezasBuenas || 0) + (reg?.piezas_buenas || 0);
            if (!registroMap?.[reg?.proceso_id]?.operarioNombre && reg?.user_id) {
              registroMap[reg.proceso_id].operarioNombre = userMap?.[reg?.user_id] || null;
            }
          }
          if (reg?.accion === 'scrap') {
            registroMap[reg.proceso_id].piezasScrap = (registroMap?.[reg?.proceso_id]?.piezasScrap || 0) + (reg?.piezas_scrap || 0);
          }
        });

        // Compute expected pieces flowing into each process (lot qty minus scrap from prior processes)
        const lotQty = lot?.cantidad || 0;
        let expectedForProcess = lotQty;

        // Enrich steps with status and elapsed time
        const enriched = routeSteps?.map((step, idx) => {
          const reg = registroMap?.[step?.id];
          const expected = expectedForProcess;

          // Update expected for next process: subtract scrap of this process
          const scrapThisProcess = reg?.piezasScrap || 0;
          const buenasThisProcess = reg?.piezasBuenas || 0;
          // Only advance expected if this process is fully done
          const totalRegistered = buenasThisProcess + scrapThisProcess;
          if (totalRegistered >= expected && expected > 0) {
            expectedForProcess = buenasThisProcess;
          }

          if (!reg) return { ...step, status: 'pendiente', elapsedTime: null, piezasBuenas: null, operarioNombre: null };

          if (reg?.inicio && reg?.termino) {
            const totalReg = (reg?.piezasBuenas || 0) + (reg?.piezasScrap || 0);
            // If total registered < expected → abierto (has records but pending pieces remain)
            if (expected > 0 && totalReg < expected) {
              return {
                ...step,
                status: 'abierto',
                elapsedTime: null,
                piezasBuenas: reg?.piezasBuenas || 0,
                piezasScrap: reg?.piezasScrap || 0,
                operarioNombre: reg?.operarioNombre || null,
              };
            }
            let elapsed = null;
            if (reg?.duracion_segundos) {
              elapsed = formatElapsed(reg?.duracion_segundos);
            } else if (reg?.inicio && reg?.termino) {
              const diffMs = new Date(reg.termino) - new Date(reg.inicio);
              elapsed = formatElapsed(Math.round(diffMs / 1000));
            }
            return {
              ...step,
              status: 'completado',
              elapsedTime: elapsed,
              piezasBuenas: reg?.piezasBuenas || 0,
              piezasScrap: reg?.piezasScrap || 0,
              operarioNombre: reg?.operarioNombre || null,
            };
          }
          if (reg?.inicio) {
            return {
              ...step,
              status: 'en_proceso',
              elapsedTime: null,
              piezasBuenas: reg?.piezasBuenas || 0,
              piezasScrap: reg?.piezasScrap || 0,
              operarioNombre: reg?.operarioNombre || null,
            };
          }
          return { ...step, status: 'pendiente', elapsedTime: null, piezasBuenas: null, operarioNombre: null };
        });

        setEnrichedSteps(enriched);
      } catch (err) {
        // fallback to lot rutaProceso
        setEnrichedSteps(lot?.rutaProceso || []);
      } finally {
        setLoadingRoute(false);
      }
    };
    fetchRouteAndRegistros();
  }, [lot]);

  const handleSavePriority = () => {
    setConfirmAction({ type: 'priority', label: 'Actualizar Prioridad', value: selectedPriority });
  };
  const handleSaveLocation = () => {
    setConfirmAction({ type: 'location', label: 'Transferir Ubicación', value: selectedLocation });
  };
  const handleConfirm = () => {
    onUpdate(lot?.id, confirmAction?.type, confirmAction?.value);
    setConfirmAction(null);
    setEditPriority(false);
    setEditLocation(false);
    setEditRoute(false);
  };

  const tabs = [
    { id: 'info', label: 'Información', icon: 'Info' },
    { id: 'route', label: 'Ruta', icon: 'Route' },
    { id: 'history', label: 'Historial', icon: 'Clock' },
  ];

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-[var(--color-card)] rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[var(--color-primary)] flex items-center justify-center flex-shrink-0">
              <Icon name="Layers" size={20} color="white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading font-semibold text-base text-[var(--color-foreground)] truncate">{lot?.idLote}</h2>
              <p className="text-xs text-[var(--color-muted-foreground)] truncate">{lot?.numeroParte} — {lot?.cliente}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <StatusBadge status={lot?.estado} />
            <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[var(--color-muted)] transition-colors">
              <Icon name="X" size={18} color="var(--color-muted-foreground)" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--color-border)] px-5">
          {tabs?.map(tab => (
            <button
              key={tab?.id}
              onClick={() => setActiveTab(tab?.id)}
              className={`flex items-center gap-2 px-3 py-3 text-sm font-caption border-b-2 transition-colors -mb-px ${activeTab === tab?.id ? 'border-[var(--color-primary)] text-[var(--color-primary)]' : 'border-transparent text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]'}`}
            >
              <Icon name={tab?.icon} size={14} color="currentColor" />
              {tab?.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'info' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'ID Proceso', value: lot?.idProceso, mono: true },
                  { label: 'Cantidad', value: `${lot?.cantidad} pzas`, mono: true },
                  { label: 'Tipo Servicio', value: lot?.tipoServicio },
                  { label: 'ODC', value: lot?.odc },
                  { label: 'Fecha Creación', value: lot?.fechaCreacion },
                  { label: 'Fecha Compromiso', value: lot?.fechaCompromiso },
                  { label: 'Operador', value: lot?.operador || '—' },
                  { label: 'Herramienta', value: lot?.herramienta },
                ]?.map(item => (
                  <div key={item?.label} className="bg-[var(--color-muted)] rounded-lg p-3">
                    <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide">{item?.label}</span>
                    <p className={`text-sm font-medium text-[var(--color-foreground)] mt-0.5 ${item?.mono ? 'font-data' : ''}`}>{item?.value}</p>
                  </div>
                ))}
              </div>

              {/* Priority Edit */}
              <div className="border border-[var(--color-border)] rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-caption font-medium text-[var(--color-foreground)]">Prioridad</span>
                  <button onClick={() => setEditPriority(!editPriority)} className="text-xs text-[var(--color-primary)] hover:underline">
                    {editPriority ? 'Cancelar' : 'Editar'}
                  </button>
                </div>
                {editPriority ? (
                  <div className="flex items-center gap-3">
                    <select
                      value={selectedPriority}
                      onChange={e => setSelectedPriority(e?.target?.value)}
                      className="flex-1 px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                    >
                      {PRIORITY_OPTIONS?.map(o => <option key={o?.value} value={o?.value}>{o?.label}</option>)}
                    </select>
                    <Button variant="default" size="sm" onClick={handleSavePriority}>Guardar</Button>
                  </div>
                ) : (
                  <PriorityBadge priority={lot?.prioridad} />
                )}
              </div>

              {/* Location Edit */}
              <div className="border border-[var(--color-border)] rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-caption font-medium text-[var(--color-foreground)]">Ubicación Actual</span>
                  <button onClick={() => setEditLocation(!editLocation)} className="text-xs text-[var(--color-primary)] hover:underline">
                    {editLocation ? 'Cancelar' : 'Transferir'}
                  </button>
                </div>
                {editLocation ? (
                  <div className="flex items-center gap-3">
                    <select
                      value={selectedLocation}
                      onChange={e => setSelectedLocation(e?.target?.value)}
                      className="flex-1 px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                    >
                      {LOCATION_OPTIONS?.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <Button variant="default" size="sm" onClick={handleSaveLocation}>Transferir</Button>
                  </div>
                ) : (
                  <span className="text-sm text-[var(--color-foreground)] flex items-center gap-2">
                    <Icon name="MapPin" size={14} color="var(--color-muted-foreground)" />
                    {lot?.ubicacionActual}
                  </span>
                )}
              </div>

              {lot?.observaciones && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <span className="text-xs font-caption text-amber-700 uppercase tracking-wide">Observaciones</span>
                  <p className="text-sm text-amber-900 mt-1">{lot?.observaciones}</p>
                </div>
              )}

              {/* Process Route Preview in Info tab */}
              <div className="border border-[var(--color-border)] rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Icon name="Route" size={14} color="var(--color-muted-foreground)" />
                  <span className="text-sm font-caption font-medium text-[var(--color-foreground)]">Progreso de Ruta</span>
                  {loadingRoute && <Icon name="Loader2" size={12} className="text-[var(--color-primary)] animate-spin" />}
                </div>
                <ProcessRouteSteps steps={enrichedSteps} />
              </div>
            </div>
          )}

          {activeTab === 'route' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-caption font-medium text-[var(--color-foreground)]">Ruta de Proceso Asignada</h3>
                <Button variant="outline" size="sm" iconName="Edit2" iconPosition="left" iconSize={14} onClick={() => setEditRoute(!editRoute)}>
                  {editRoute ? 'Cancelar' : 'Modificar Ruta'}
                </Button>
              </div>
              {loadingRoute ? (
                <div className="flex items-center gap-2 py-4 justify-center">
                  <Icon name="Loader2" size={20} className="text-[var(--color-primary)] animate-spin" />
                  <span className="text-sm text-[var(--color-muted-foreground)]">Cargando ruta...</span>
                </div>
              ) : (
                <>
                  <div className="bg-[var(--color-muted)] rounded-lg p-4">
                    <ProcessRouteSteps steps={enrichedSteps} />
                  </div>
                  <div className="flex flex-col gap-2">
                    {enrichedSteps?.map((step, idx) => (
                      <div key={step?.id || idx} className={`flex items-center gap-3 p-3 bg-[var(--color-card)] border rounded-lg ${step?.status === 'completado' ? 'border-emerald-300' : step?.status === 'en_proceso' ? 'border-sky-300' : step?.status === 'abierto' ? 'border-amber-300' : 'border-[var(--color-border)]'}`}>
                        <span className={`w-6 h-6 rounded-full text-white text-xs flex items-center justify-center font-bold flex-shrink-0 ${step?.status === 'completado' ? 'bg-emerald-500' : step?.status === 'en_proceso' ? 'bg-sky-500' : step?.status === 'abierto' ? 'bg-amber-500' : 'bg-[var(--color-primary)]'}`}>{idx + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[var(--color-foreground)]">{step?.label}</p>
                          {step?.elapsedTime && (
                            <p className="text-xs text-emerald-600 flex items-center gap-1 mt-0.5">
                              <Icon name="Clock" size={10} color="currentColor" />
                              Tiempo: {step?.elapsedTime}
                            </p>
                          )}
                          {step?.status === 'en_proceso' && (
                            <p className="text-xs text-sky-600 flex items-center gap-1 mt-0.5">
                              <Icon name="Play" size={10} color="currentColor" />
                              En progreso
                            </p>
                          )}
                          {step?.status === 'abierto' && (
                            <p className="text-xs text-amber-600 flex items-center gap-1 mt-0.5">
                              <Icon name="AlertCircle" size={10} color="currentColor" />
                              Piezas pendientes
                            </p>
                          )}
                          {step?.piezasBuenas != null && step?.piezasBuenas > 0 && (
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Icon name="CheckCircle" size={10} color="currentColor" />
                              {step?.piezasBuenas} pzas buenas
                            </p>
                          )}
                          {step?.operarioNombre && (
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Icon name="User" size={10} color="currentColor" />
                              {step?.operarioNombre}
                            </p>
                          )}
                        </div>
                        <span className={`text-xs font-caption px-2 py-0.5 rounded-full font-semibold ${step?.status === 'completado' ? 'bg-emerald-100 text-emerald-800' : step?.status === 'en_proceso' ? 'bg-sky-100 text-sky-800' : step?.status === 'abierto' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>
                          {step?.status === 'completado' ? 'Completado' : step?.status === 'en_proceso' ? 'En Proceso' : step?.status === 'abierto' ? 'Abierto' : 'Pendiente'}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="flex flex-col gap-3">
              {lot?.historial?.map((event, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-muted)] flex items-center justify-center flex-shrink-0">
                      <Icon name={event?.icon} size={14} color="var(--color-muted-foreground)" />
                    </div>
                    {idx < lot?.historial?.length - 1 && <div className="w-0.5 flex-1 bg-[var(--color-border)] my-1" />}
                  </div>
                  <div className="flex-1 pb-3">
                    <p className="text-sm font-medium text-[var(--color-foreground)]">{event?.accion}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">{event?.operador} — {event?.fecha}</p>
                    {event?.detalle && <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">{event?.detalle}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--color-border)] px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
          <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" iconName="Printer" iconPosition="left" iconSize={14}>Imprimir</Button>
            <Button variant="default" size="sm" iconName="ExternalLink" iconPosition="left" iconSize={14}>Ver en Operador</Button>
          </div>
        </div>
      </div>
      {/* Confirm Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/60">
          <div className="bg-[var(--color-card)] rounded-xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <Icon name="AlertTriangle" size={20} color="var(--color-warning)" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-base text-[var(--color-foreground)]">Confirmar Acción</h3>
                <p className="text-xs text-[var(--color-muted-foreground)]">{confirmAction?.label}</p>
              </div>
            </div>
            <p className="text-sm text-[var(--color-foreground)] mb-5">
              ¿Desea {confirmAction?.label?.toLowerCase()} del lote <strong>{lot?.idLote}</strong> a <strong>{confirmAction?.value}</strong>?
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>Cancelar</Button>
              <Button variant="default" size="sm" onClick={handleConfirm}>Confirmar</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}