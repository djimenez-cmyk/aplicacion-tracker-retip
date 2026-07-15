import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TopNavigation from 'components/ui/TopNavigation';


import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import LotFilters from './components/LotFilters';
import LotTableRow from './components/LotTableRow';
import LotCardMobile from './components/LotCardMobile';
import BulkActionBar from './components/BulkActionBar';
import LotDetailModal from './components/LotDetailModal';
import AssignRouteModal from './components/AssignRouteModal';

import { supabase } from 'lib/supabase';
import MediaViewerModal from '../historial-lotes-completos/components/MediaViewerModal'; 

const COLUMNS = [
  { key: 'select', label: '', width: 'w-10' },
  { key: 'idProceso', label: 'Orden' },
  { key: 'idLote', label: 'Lote' },
  { key: 'numeroParte', label: 'Herramienta' },
  { key: 'descripcion', label: 'descripcion' },
  { key: 'descripcionTc', label: 'descripcion tc' },
  { key: 'cantidad', label: 'Cant. Ini' },
  { key: 'cantidad', label: 'Scrap' },
  { key: 'estado', label: 'Estado' },
  { key: 'prioridad', label: 'Prio' },
  { key: 'fechaCreacion', label: 'F. Creac.' },
  { key: 'archivos', label: 'Archivos' }, // <-- Columna inyectada para simular el Historial
  { key: 'expand', label: '', width: 'w-10' },
];

function mapLineaToPedido(linea, index) {
  return {
    id: linea?.id,
    idProceso: linea?.documento?.documento_id || `PROC-${index + 1}`,
    idLote: linea?.lote_id || `LT-${linea?.id?.slice(0, 8)}`,
    numeroParte: linea?.numero_parte || '',
    herramienta: linea?.herramienta || linea?.herramienta_cat?.descripcion || '',
    herramienta_id: linea?.herramienta_id || linea?.herramienta_cat?.id || null,
    herramienta_descripcion: linea?.herramienta_cat?.descripcion || null,
    herramienta_descripcion_tc: linea?.herramienta_cat?.descripcion_tc || null,
    cantidad: linea?.cantidad || 0,
    estado: linea?.estatus?.clave === 'en_progreso' ? 'en_proceso'
      : linea?.estatus?.clave === 'completado' ? 'terminado'
      : linea?.estatus?.clave === 'cancelado' ? 'rechazado'
      : 'en_espera',
    ubicacionActual: null,
    prioridad: linea?.prioridad?.clave || null,
    cliente: linea?.documento?.cliente?.nombre || '',
    idCliente: linea?.documento?.cliente?.id || '',
    odc: linea?.documento?.documento_id || '',
    documentoClienteId: linea?.documento?.id || null,
    tipoServicio: null,
    operador: null,
    fechaCreacion: linea?.created_at
      ? new Date(linea?.created_at)?.toLocaleDateString('es-MX')
      : '',
    fechaCompromiso: linea?.documento?.fecha_compromiso
      ? new Date(linea?.documento?.fecha_compromiso)?.toLocaleDateString('es-MX')
      : '',
    observaciones: linea?.descripcion || null,
    rutaProceso: [],
    historial: [],
  };
}

export default function LotManagement() {
  const navigate = useNavigate();
  const [lots, setLots] = useState([]);
  const [loadingLots, setLoadingLots] = useState(true);
  const [lotsError, setLotsError] = useState(null);
  const [filters, setFilters] = useState({ client:'', search: '', status: '', location: '', priority: '', dateFrom: '', dateTo: '', lastProcess: '' });
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [detailLot, setDetailLot] = useState(null);
  const [mediaLot, setMediaLot] = useState(null); // <-- Estado para controlar el visor multimedia
  const [showAssignRoute, setShowAssignRoute] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'fechaCreacion', dir: 'desc' });
  const [lotProcessStatus, setLotProcessStatus] = useState({});
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const fetchLots = useCallback(async () => {
    setLoadingLots(true);
    setLotsError(null);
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
          herramienta_cat:cat_herramientas(id, numero_parte, descripcion,descripcion_tc),
          prioridad:cat_prioridades(id, nombre, clave),
          estatus:cat_estatus(id, nombre, clave)
        `)
        ?.order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      
      const mappedLots = (data || [])?.map(mapLineaToPedido);
      setLots(mappedLots);

      const lotIds = mappedLots?.map(l => l?.id)?.filter(Boolean);
      if (lotIds?.length > 0) {
        const { data: registros, error: regError } = await supabase
          ?.from('operador_registros')
          ?.select('linea_pedido_id, proceso_id, accion, piezas_buenas, piezas_scrap, created_at')
          ?.in('linea_pedido_id', lotIds)
          ?.order('created_at', { ascending: true });

        if (!regError && registros) {
          const byLot = {};
          for (const reg of registros) {
            if (!reg?.linea_pedido_id) continue;
            if (!byLot?.[reg?.linea_pedido_id]) byLot[reg.linea_pedido_id] = [];
            byLot?.[reg?.linea_pedido_id]?.push(reg);
          }

          const statusMap = {};
          for (const [lotId, regs] of Object.entries(byLot)) {
            const sorted = [...regs]?.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            const lastProcesoId = sorted?.[0]?.proceso_id;

            const procesoRegs = regs?.filter(r => r?.proceso_id === lastProcesoId);
            const scrapAcumulado = regs?.reduce((acc, r) => acc + (r?.piezas_scrap || 0),0);
            const hasInicio = procesoRegs?.some(r => r?.accion === 'inicio');
            const terminoReg = procesoRegs?.find(r => r?.accion === 'termino');
            
            const lot = mappedLots?.find(l => l?.id === lotId);
            const cantidad = lot?.cantidad || 0;

            const lastReg = [...procesoRegs]?.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))?.[0];
            const piezasBuenasTotales = procesoRegs?.reduce((acc, r) => acc + (r?.piezas_buenas || 0),0);

            if (lastReg?.accion === 'inicio') {
              statusMap[lotId] = 'activo';
            } else if (hasInicio && terminoReg) {
              const piezasBuenas = terminoReg?.piezas_buenas ?? 0;
              if (piezasBuenasTotales < cantidad - scrapAcumulado) {
                statusMap[lotId] = 'abierto';
              } else {
                statusMap[lotId] = 'completo';
              }
            }
          }
          setLotProcessStatus(statusMap);
        }
      }
    } catch (err) {
      setLotsError(err?.message || 'Error al cargar los lotes');
    } finally {
      setLoadingLots(false);
    }
  }, []);

  useEffect(() => {
    fetchLots();
  }, [fetchLots]);

  function parseFecha(fecha) {
    const [dia, mes, anio] = fecha?.split("/");
    return new Date(`${anio}-${mes}-${dia}`);
  }

  const handleFilterChange = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));
  const handleClearFilters = () => setFilters({ client: '', search: '', status: '', location: '', priority: '', dateFrom: '', dateTo: '', lastProcess: '' });

  const filteredLots = useMemo(() => {
    return lots?.filter(lot => {
      if (filters?.search) {
        const q = filters?.search?.toLowerCase();
        if (!lot?.idLote?.toLowerCase()?.includes(q) && !lot?.numeroParte?.toLowerCase()?.includes(q) && !lot?.cliente?.toLowerCase()?.includes(q) && !lot?.herramienta?.toLowerCase()?.includes(q)&& !lot?.odc?.toLowerCase()?.includes(q)) return false;
      }
      if (filters?.client && lot?.idCliente !== filters?.client) return false;
      if (filters?.status && lot?.estado !== filters?.status) return false;
      if (lot?.estado === 'terminado') return false;
      if (filters?.location && lot?.ubicacionActual?.toLowerCase() !== filters?.location?.toLowerCase()) return false;
      if (filters?.priority && lot?.prioridad !== filters?.priority) return false;
      if (filters?.dateFrom) {
        const [year, month, day] = filters?.dateFrom?.split("-");
        const from = new Date(year, month - 1, day);
        const fechaLote = parseFecha(lot?.fechaCreacion);

        if (fechaLote < from) return false;
      }

      if (filters?.dateTo) {
        const [year, month, day] = filters?.dateTo?.split("-");
        const to = new Date(year, month - 1, day);
        const fechaLote = parseFecha(lot?.fechaCreacion);

        if (fechaLote > to) return false;
      }
      if (filters?.lastProcess) {
        const ps = lotProcessStatus?.[lot?.id];
        if (filters?.lastProcess === 'activo' && ps !== 'activo') return false;
        if (filters?.lastProcess === 'abierto' && ps !== 'abierto') return false;
      }
      return true;
    });
  }, [lots, filters, lotProcessStatus]);

  const handleToggleExpand = (id) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      next?.has(id) ? next?.delete(id) : next?.add(id);
      return next;
    });
  };

  const handleToggleSelect = (id) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      next?.has(id) ? next?.delete(id) : next?.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedRows?.size === filteredLots?.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(filteredLots.map(l => l.id)));
    }
  };

  const handleLotUpdate = (id, type, value) => {
    setLots(prev => prev?.map(lot => {
      if (lot?.id !== id) return lot;
      if (type === 'priority') return { ...lot, prioridad: value };
      if (type === 'location') return { ...lot, ubicacionActual: value };
      return lot;
    }));
    if (detailLot?.id === id) {
      setDetailLot(prev => {
        if (!prev) return prev;
        if (type === 'priority') return { ...prev, prioridad: value };
        if (type === 'location') return { ...prev, ubicacionActual: value };
        return prev;
      });
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedRows?.size === 0) return;
    const confirmed = window.confirm(`¿Estás seguro de eliminar ${selectedRows?.size} lote${selectedRows?.size > 1 ? 's' : ''}? Esta acción no se puede deshacer.`);
    if (!confirmed) return;

    setDeleteLoading(true);
    setDeleteError(null);
    try {
      const selectedIds = Array.from(selectedRows);
      const selectedLots = lots?.filter(l => selectedIds?.includes(l?.id));

      const { data: lineasData } = await supabase
        ?.from('lineas_pedido')
        ?.select('id, documento_id')
        ?.in('id', selectedIds);

      const docIdsFromLineas = [...new Set((lineasData || [])?.map(l => l?.documento_id)?.filter(Boolean))];

      await supabase
        ?.from('operador_registros')
        ?.delete()
        ?.in('linea_pedido_id', selectedIds);

      const { error: deleteError } = await supabase
        ?.from('lineas_pedido')
        ?.delete()
        ?.in('id', selectedIds);

      if (deleteError) throw deleteError;

      if (docIdsFromLineas?.length > 0) {
        const { data: remainingLineas } = await supabase
          ?.from('lineas_pedido')
          ?.select('documento_id')
          ?.in('documento_id', docIdsFromLineas);

        const docsWithRemainingLineas = new Set((remainingLineas || [])?.map(l => l?.documento_id));
        const docsToDelete = docIdsFromLineas?.filter(id => !docsWithRemainingLineas?.has(id));

        if (docsToDelete?.length > 0) {
          await supabase
            ?.from('documentos_cliente')
            ?.delete()
            ?.in('id', docsToDelete);
        }
      }

      setSelectedRows(new Set());
      await fetchLots();
    } catch (err) {
      setDeleteError(err?.message || 'Error al eliminar los lotes');
    } finally {
      setDeleteLoading(false);
    }
  };

  const statsData = useMemo(() => ({
    total: lots?.length,
    enProceso: lots?.filter(l => l?.estado === 'en_proceso')?.length,
    terminados: lots?.filter(l => l?.estado === 'terminado')?.length,
    enEspera: lots?.filter(l => l?.estado === 'en_espera')?.length,
    rechazados: lots?.filter(l => l?.estado === 'rechazado')?.length,
    altaPrioridad: lots?.filter(l => l?.prioridad === 'alta')?.length,
  }), [lots]);

  const allSelected = filteredLots?.length > 0 && selectedRows?.size === filteredLots?.length;
  const someSelected = selectedRows?.size > 0 && selectedRows?.size < filteredLots?.length;

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      <div className="pt-[60px]">
        <main className="px-4 md:px-6 lg:px-8 py-6 max-w-screen-2xl mx-auto">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-heading font-bold text-[var(--color-foreground)]">Gestión de Lotes</h1>
              <p className="text-sm text-[var(--color-muted-foreground)] mt-1">Administración y seguimiento de lotes de producción generados automáticamente</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" iconName="RefreshCw" iconPosition="left" iconSize={14} onClick={fetchLots}>
                Actualizar
              </Button>
              <Button variant="default" size="sm" iconName="Plus" iconPosition="left" iconSize={14} onClick={() => navigate('/order-reception')}>
                Nueva ODC
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[
              { label: 'Total Lotes', value: statsData?.total, icon: 'Layers', color: 'text-slate-700', bg: 'bg-slate-200' },
              { label: 'En Proceso', value: statsData?.enProceso, icon: 'Play', color: 'text-blue-700', bg: 'bg-blue-200' },
              { label: 'Terminados', value: statsData?.terminados, icon: 'CheckCircle', color: 'text-emerald-700', bg: 'bg-emerald-200' },
              { label: 'En Espera', value: statsData?.enEspera, icon: 'PauseCircle', color: 'text-amber-700', bg: 'bg-amber-200' },
              { label: 'Rechazados', value: statsData?.rechazados, icon: 'XCircle', color: 'text-red-700', bg: 'bg-red-200' },
              { label: 'Alta Prioridad', value: statsData?.altaPrioridad, icon: 'AlertTriangle', color: 'text-orange-700', bg: 'bg-orange-200' },
            ]?.map(stat => (
              <div key={stat?.label} className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3 md:p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${stat?.bg} flex items-center justify-center flex-shrink-0 self-center`}>
                  <Icon name={stat?.icon} size={20} color="currentColor" className={stat?.color} />
                </div>
                <div className="min-w-0 flex flex-col justify-center">
                  <p className="font-sans text-xl font-bold text-[var(--color-foreground)]">{stat?.value}</p>
                  <p className="text-xs font-caption text-[var(--color-muted-foreground)] leading-tight">{stat?.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Nav */}
          <div className="flex flex-wrap gap-2 mb-5">
            {[
              { label: 'Recepción de Pedidos', path: '/order-reception', icon: 'PackageOpen' },
              { label: 'Dashboard', path: '/production-dashboard', icon: 'LayoutDashboard' },
              { label: 'Operador', path: '/operator-mobile-interface', icon: 'Smartphone' },
              { label: 'Portal Ventas', path: '/sales-status-portal', icon: 'TrendingUp' },
            ]?.map(nav => (
              <button
                key={nav?.path}
                onClick={() => navigate(nav?.path)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-caption text-[var(--color-muted-foreground)] bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all"
              >
                <Icon name={nav?.icon} size={14} color="currentColor" />
                {nav?.label}
              </button>
            ))}
          </div>

          {/* Filters */}
          <LotFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            resultCount={filteredLots?.length}
            totalCount={lots?.length}
            onClearFilters={handleClearFilters}
          />

          {/* Bulk Actions Header */}
          {selectedRows?.size > 0 && (
            <div className="flex items-center gap-3 mb-3 p-3 bg-red-50 border border-red-200 rounded-lg flex-wrap">
              <span className="text-sm font-caption text-red-800">{selectedRows?.size} lote{selectedRows?.size > 1 ? 's' : ''} seleccionado{selectedRows?.size > 1 ? 's' : ''}</span>
              <div className="flex gap-2 flex-wrap">
                <Button variant="destructive" size="xs" iconName="Trash2" iconPosition="left" iconSize={12} onClick={handleDeleteSelected} disabled={deleteLoading}>
                  {deleteLoading ? 'Eliminando...' : 'Eliminar Lotes'}
                </Button>
              </div>
              <button onClick={() => setSelectedRows(new Set())} className="ml-auto text-xs text-red-600 hover:underline">Cancelar</button>
            </div>
          )}

          {/* Error Banner for delete */}
          {deleteError && (
            <div className="flex items-center gap-3 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg">
              <Icon name="AlertCircle" size={16} className="text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700 flex-1">{deleteError}</p>
              <button onClick={() => setDeleteError(null)} className="text-red-500 hover:text-red-700">
                <Icon name="X" size={14} />
              </button>
            </div>
          )}

          {/* Error Banner for main lots */}
          {lotsError && (
            <div className="flex items-center gap-3 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg">
              <Icon name="AlertCircle" size={16} className="text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700 flex-1">{lotsError}</p>
              <button onClick={() => setLotsError(null)} className="text-red-500 hover:text-red-700">
                <Icon name="X" size={14} />
              </button>
            </div>
          )}

          {/* Desktop Table */}
          <div className="hidden lg:block bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[var(--color-muted)] border-b border-[var(--color-border)]">
                    <th className="px-3 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        ref={el => { if (el) el.indeterminate = someSelected; }}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-[var(--color-border)] accent-[var(--color-primary)] cursor-pointer"
                        aria-label="Seleccionar todos"
                      />
                    </th>
                    {COLUMNS?.slice(1)?.map(col => (
                      <th key={col?.key} className={`px-3 py-3 text-left text-xs font-caption font-semibold text-[var(--color-muted-foreground)] uppercase tracking-wide whitespace-nowrap ${col?.width || ''}`}>
                        {col?.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingLots ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Icon name="Loader2" size={32} className="text-[var(--color-primary)] animate-spin" />
                          <p className="text-sm text-[var(--color-muted-foreground)]">Cargando lotes...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredLots?.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Icon name="SearchX" size={40} color="var(--color-muted-foreground)" />
                          <p className="text-[var(--color-muted-foreground)] font-caption">No se encontraron lotes en proceso o pendientes</p>
                          <Button variant="outline" size="sm" onClick={handleClearFilters}>Limpiar filtros</Button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredLots?.map(lot => (
                      <LotTableRow
                        key={lot?.id}
                        lot={lot}
                        selected={selectedRows?.has(lot?.id)}
                        onSelect={handleToggleSelect}
                        expanded={expandedRows?.has(lot?.id)}
                        onExpand={handleToggleExpand}
                        onViewDetail={setDetailLot}
                        onViewMedia={setMediaLot} // <-- Inyección de prop requerida
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loadingLots && filteredLots?.length > 0 && (
              <div className="px-4 py-3 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-muted-foreground)] font-caption">
                <span>Mostrando {filteredLots?.length} de {lots?.length} lotes</span>
                <span>Datos en tiempo real desde base de datos</span>
              </div>
            )}
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {loadingLots ? (
              <div className="flex flex-col items-center gap-3 py-12">
                <Icon name="Loader2" size={32} className="text-[var(--color-primary)] animate-spin" />
                <p className="text-sm text-[var(--color-muted-foreground)]">Cargando lotes...</p>
              </div>
            ) : filteredLots?.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-12">
                <Icon name="SearchX" size={40} color="var(--color-muted-foreground)" />
                <p className="text-[var(--color-muted-foreground)] font-caption text-sm">No se encontraron lotes en proceso o pendientes</p>
                <Button variant="outline" size="sm" onClick={handleClearFilters}>Limpiar filtros</Button>
              </div>
            ) : (
              filteredLots?.map(lot => (
                <LotCardMobile
                  key={lot?.id}
                  lot={lot}
                  selected={selectedRows?.has(lot?.id)}
                  onSelect={handleToggleSelect}
                  onViewDetail={setDetailLot}
                />
              ))
            )}
          </div>
        </main>
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedCount={selectedRows?.size}
        onClear={() => setSelectedRows(new Set())}
        onBulkAction={(action) => { if (action === 'delete') handleDeleteSelected(); }}
      />

      {/* Lot Detail Modal */}
      {detailLot && (
        <LotDetailModal
          lot={detailLot}
          onClose={() => setDetailLot(null)}
          onUpdate={handleLotUpdate}
        />
      )}

      {/* Assign Route Modal */}
      {showAssignRoute && (
        <AssignRouteModal
          selectedCount={selectedRows?.size}
          onClose={() => setShowAssignRoute(false)}
          onAssign={(steps) => {
            setShowAssignRoute(false);
            setSelectedRows(new Set());
          }}
        />
      )}

      {/* Media Viewer Modal */}
      {mediaLot && (
        <MediaViewerModal
          lote={mediaLot}
          onClose={() => setMediaLot(null)}
        />
      )}
    </div>
  );
}