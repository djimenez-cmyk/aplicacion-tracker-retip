import React, { useState, useEffect, useCallback } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';
import MediaViewerModal from './components/MediaViewerModal';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr)?.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function parseFecha(fecha) {
  const [anio, mes, dia] = fecha?.split("/");
  return new Date(`${anio}-${mes}-${dia}`);
}

export default function HistorialLotesCompletos() {
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedLote, setSelectedLote] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Filter state
  const [filterClient, setFilterClient] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [clientOptions, setClientOptions] = useState([]);

  // Fetch clients for filter dropdown
  useEffect(() => {
    const fetchClients = async () => {
      const { data, error } = await supabase?.from('cat_clientes')?.select('id, nombre')?.order('nombre', { ascending: true });
      if (!error && data) setClientOptions(data);
    };
    fetchClients();
  }, []);

  const hasActiveFilters = filterClient || filterDateFrom || filterDateTo;

  const clearFilters = () => {
    setFilterClient('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setCurrentPage(1);
  };

  const fetchLotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        ?.from('lineas_pedido')
        ?.select(`
          id,
          lote_id,
          numero_parte,
          herramienta,
          created_at,
          cat_estatus(clave, nombre),
          cat_herramientas(descripcion, numero_parte),
          fecha_entrega(created_at),
          numero_documento,
          documentos_cliente(
            id,
            documento_id,
            fecha_recepcion,
            fecha_compromiso,
            cat_clientes(id,nombre)
          )
        `)
        ?.eq('estatus_id', '64928907-8409-482b-8d0a-e371c8d42ae8')
        ?.order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      //console.log(data);
      setLotes(data || []);
    } catch (err) {
      console.error('Error cargando historial:', err);
      setError('Error al cargar el historial de lotes: ' + err?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLotes();
  }, [fetchLotes]);
  //console.log(lotes);
  //console.log(filterDateFrom);
  const filtered = lotes?.filter(l => {
    // Search filter
    if (search?.trim()) {
      const q = search?.toLowerCase();
      const matchesSearch = (
        l?.documentos_cliente?.cat_clientes?.nombre?.toLowerCase()?.includes(q) ||
        l?.documentos_cliente?.documento_id?.toLowerCase()?.includes(q) ||
        l?.lote_id?.toLowerCase()?.includes(q) ||
        l?.herramienta?.toLowerCase()?.includes(q) ||
        l?.cat_herramientas?.descripcion?.toLowerCase()?.includes(q) ||
        l?.numero_parte?.toLowerCase()?.includes(q)
      );
      if (!matchesSearch) return false;
    }
    // Client filter
    if (filterClient) {
      const clientId = l?.documentos_cliente?.cat_clientes?.id;
      if (String(clientId) !== String(filterClient)) return false;
    }
    // Date from filter (based on fecha_recepcion)
    if (filterDateFrom) {
      const [year, month, day] = filterDateFrom?.split("-");
      const from = new Date(year, month - 1, day);
      //const recepcion = parseFecha(l?.documentos_cliente?.fecha_recepcion);
      const recepcion = new Date(l?.documentos_cliente?.fecha_recepcion);
      if (!recepcion || recepcion < from) return false;
    }
    // Date to filter (based on fecha_recepcion)
    if (filterDateTo) {
      const [year, month, day] = filterDateTo?.split("-");
      const to = new Date(year, month - 1, day);
      const recepcion = new Date(l?.documentos_cliente?.fecha_recepcion);
      if (!recepcion || recepcion > to) return false;
    }
    return true;
  });

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedData = filtered?.slice(startIndex, endIndex);

  const openMedia = (lote) => {
    setSelectedLote({
      loteId: lote?.lote_id,
      documentoId: lote?.documentos_cliente?.id,
      cliente: lote?.documentos_cliente?.cat_clientes?.nombre || '—',
    });
  };
 
  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      <main className="pt-[var(--nav-height)] px-4 md:px-6 lg:px-8 pb-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 bg-[var(--color-primary)] rounded-lg">
                <Icon name="CheckCircle2" size={18} color="white" strokeWidth={2} />
              </div>
              <h1 className="font-heading font-bold text-xl text-[var(--color-text-primary)]">
                Historial de Lotes Completos
              </h1>
            </div>
            <p className="font-caption text-sm text-[var(--color-text-secondary)] ml-10">
              Registro de todos los lotes finalizados con sus documentos y fotografías
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            iconName="RefreshCw"
            iconPosition="left"
            onClick={fetchLotes}
            disabled={loading}
          >
            Actualizar
          </Button>
        </div>

        {/* Filters Section */}
        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-5 mb-4">
          <div className="flex flex-col gap-4">
            {/* Header row with title and clear button */}
            <div className="flex items-center justify-between">
              {/*
              <div className="flex items-center gap-2">
                <Icon name="Filter" size={15} color="var(--color-text-secondary)" strokeWidth={2} />
                <span className="font-caption text-sm font-medium text-[var(--color-text-secondary)]">Filtros</span>
              </div>
              */}
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} iconName="X" iconPosition="left" iconSize={14}>
                  Limpiar filtros
                </Button>
              )}
            </div>
            {/* Search Bar */}
            <div className="mb-1">
              <div className="relative max-w-md">
                <Icon
                  name="Search"
                  size={16}
                  color="var(--color-text-secondary)"
                  strokeWidth={2}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="Buscar por cliente, orden, lote, herramienta..."
                  value={search}
                  onChange={e => setSearch(e?.target?.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg font-caption text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  >
                    <Icon name="X" size={14} color="currentColor" strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>
            {/* Filter inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Cliente */}
              <div>
                <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Cliente</label>
                <select
                  value={filterClient}
                  onChange={e => { setFilterClient(e?.target?.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                >
                  <option value="">Todos los clientes</option>
                  {clientOptions?.map(client => (
                    <option key={client?.id} value={client?.id}>
                      {client?.nombre}
                    </option>
                  ))}
                </select>
              </div>
              {/* Fecha Desde */}
              <div>
                <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Fecha desde</label>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={e => { setFilterDateFrom(e?.target?.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                />
              </div>
              {/* Fecha Hasta */}
              <div>
                <label className="block text-xs font-caption text-[var(--color-muted-foreground)] mb-1">Fecha hasta</label>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={e => { setFilterDateTo(e?.target?.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-md bg-[var(--color-background)] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar 
        <div className="mb-5">
          <div className="relative max-w-md">
            <Icon
              name="Search"
              size={16}
              color="var(--color-text-secondary)"
              strokeWidth={2}
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Buscar por cliente, orden, lote, herramienta..."
              value={search}
              onChange={e => setSearch(e?.target?.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg font-caption text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                <Icon name="X" size={14} color="currentColor" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
        */}

        {/* Table */}
        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl overflow-hidden">
          {/* Table Header */}
          <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon name="Table2" size={15} color="var(--color-text-secondary)" strokeWidth={2} />
              <span className="font-caption text-sm font-medium text-[var(--color-text-secondary)]">
                {loading ? 'Cargando...' : `${filtered?.length} lote${filtered?.length !== 1 ? 's' : ''} completado${filtered?.length !== 1 ? 's' : ''}`}
              </span>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Icon name="Loader" size={28} color="var(--color-primary)" strokeWidth={2} className="animate-spin" />
              <p className="font-caption text-sm text-[var(--color-text-secondary)]">Cargando historial de lotes...</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Icon name="AlertCircle" size={32} color="var(--color-error)" strokeWidth={1.5} />
              <p className="font-caption text-sm text-[var(--color-error)]">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchLotes}>Reintentar</Button>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && filtered?.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Icon name="Inbox" size={36} color="var(--color-text-secondary)" strokeWidth={1.5} />
              <p className="font-caption text-sm text-[var(--color-text-secondary)]">
                {search ? 'No se encontraron lotes con ese criterio de búsqueda' : 'No hay lotes completados registrados'}
              </p>
            </div>
          )}

          {/* Table Content */}
          {!loading && !error && filtered?.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="bg-[var(--color-muted)]">
                    {['Cliente', 'Orden', 'Lote', 'Herramienta', 'Fecha Recepción', 'Fecha Entrega', 'Numero Documento', 'Archivos']?.map(col => (
                      <th
                        key={col}
                        className="px-4 py-3 text-left font-caption font-semibold text-xs text-[var(--color-text-secondary)] uppercase tracking-wider whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {paginatedData?.map((lote) => {
                    const cliente = lote?.documentos_cliente?.cat_clientes?.nombre || '—';
                    const orden = lote?.documentos_cliente?.documento_id || '—';
                    const loteId = lote?.lote_id || '—';
                    const herramienta = lote?.cat_herramientas?.descripcion || lote?.herramienta || lote?.numero_parte || '—';
                    const fechaRecepcion = formatDate(lote?.documentos_cliente?.fecha_recepcion);
                    //const fechaEntrega = formatDate(lote?.documentos_cliente?.fecha_compromiso);
                    const fechaEntrega = formatDate(lote?.fecha_entrega[0]?.created_at)
                    const numeroDocumento = lote?.numero_documento || 'sin documento asignado';

                    return (
                      <tr
                        key={lote?.id}
                        className="hover:bg-[var(--color-muted)] transition-colors duration-150"
                      >
                        {/* Cliente */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center flex-shrink-0">
                              <Icon name="Building2" size={13} color="var(--color-primary)" strokeWidth={2} />
                            </div>
                            <span className="font-caption text-sm text-[var(--color-text-primary)] font-medium">{cliente}</span>
                          </div>
                        </td>

                        {/* Orden */}
                        <td className="px-4 py-3.5">
                          <span className="font-caption text-sm text-[var(--color-text-primary)] font-mono">{orden}</span>
                        </td>

                        {/* Lote */}
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--color-success)]/10 text-[var(--color-success)] rounded-md font-caption text-xs font-semibold">
                            <Icon name="CheckCircle2" size={11} color="currentColor" strokeWidth={2.5} />
                            {loteId}
                          </span>
                        </td>

                        {/* Herramienta */}
                        <td className="px-4 py-3.5">
                          <span className="font-caption text-sm text-[var(--color-text-primary)]">{herramienta}</span>
                        </td>

                        {/* Fecha Recepción */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <Icon name="CalendarDays" size={13} color="var(--color-text-secondary)" strokeWidth={2} />
                            <span className="font-caption text-sm text-[var(--color-text-secondary)]">{fechaRecepcion}</span>
                          </div>
                        </td>

                        {/* Fecha Entrega */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <Icon name="CalendarCheck" size={13} color="var(--color-text-secondary)" strokeWidth={2} />
                            <span className="font-caption text-sm text-[var(--color-text-secondary)]">{fechaEntrega}</span>
                          </div>
                        </td>

                        
                        {/* Numero Documento */}
                        <td className="px-4 py-3.5">
                          <span className="font-caption text-sm text-[var(--color-text-primary)]">{numeroDocumento}</span>
                        </td>

                        {/* Archivos */}
                        <td className="px-4 py-3.5">
                          <button
                            onClick={() => openMedia(lote)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white rounded-lg font-caption text-xs font-medium transition-all duration-200 group"
                            title="Ver fotos y documentos del lote"
                          >
                            <Icon name="FolderOpen" size={13} color="currentColor" strokeWidth={2} />
                            Ver archivos
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex justify-between items-center mt-4 px-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg shadow-sm font-medium text-sm transition-all duration-200 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Anterior
              </button>

              <span className="text-sm font-medium text-gray-600 bg-gray-100 px-4 py-2 rounded-lg">
                Página <span className="font-bold text-gray-800">{currentPage}</span> de <span className="font-bold text-gray-800">{Math.ceil(filtered?.length / itemsPerPage)}</span>
              </span>

              <button
                onClick={() => setCurrentPage(p => Math.min(p + 1, Math.ceil(filtered?.length / itemsPerPage)))}
                disabled={currentPage === Math.ceil(filtered?.length / itemsPerPage)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg shadow-sm font-medium text-sm transition-all duration-200 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700"
              >
                Siguiente
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            </div>
          )}
        </div>
      </main>
      {/* Media Viewer Modal */}
      {selectedLote && (
        <MediaViewerModal
          lote={selectedLote}
          onClose={() => setSelectedLote(null)}
        />
      )}
    </div>
  );
}
