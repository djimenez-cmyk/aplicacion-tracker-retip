import React, { useState, useEffect } from "react";
import Icon from "components/AppIcon";
import Button from "components/ui/Button";
import { supabase } from "../../../lib/supabase";

const ESTADO_CONFIG = {
  en_progreso: { label: "En Proceso", bg: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  en_espera: { label: "En Espera", bg: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  completado: { label: "Completado", bg: "bg-green-100 text-green-700", dot: "bg-green-500" },
  cancelado: { label: "Cancelado", bg: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  // lotes_registro states
  en_proceso: { label: "En Proceso", bg: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  terminado: { label: "Terminado", bg: "bg-green-100 text-green-700", dot: "bg-green-500" },
  rechazado: { label: "Rechazado", bg: "bg-red-100 text-red-700", dot: "bg-red-500" },
  retrasado: { label: "Retrasado", bg: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const PRIORIDAD_CONFIG = {
  alta: { label: "Alta", color: "text-red-600" },
  media: { label: "Media", color: "text-amber-600" },
  normal: { label: "Normal", color: "text-amber-600" },
  baja: { label: "Baja", color: "text-green-600" },
};

export default function ActiveLotsTable({ filterEstado, onDrillDown, refreshCount, filters }) {
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState("id_lote");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 5;

  useEffect(() => {
    async function fetchLots() {
      setLoading(true);
      try {
        const fechaInicioISO = filters?.fechaInicio ? new Date(filters.fechaInicio + "T00:00:00")?.toISOString() : null;
        const fechaFinISO = filters?.fechaFin ? new Date(filters.fechaFin + "T23:59:59")?.toISOString() : null;

        // ── Fetch lineas_pedido with estatus = "En Proceso" ──────────────────
        let query = supabase
          ?.from("lineas_pedido")
          ?.select(`
            id,
            numero_parte,
            cantidad,
            estatus_id,
            prioridad_id,
            created_at,
            lote_id,
            cat_estatus!inner(clave),
            documentos_cliente(documento_id, cat_clientes(nombre)),
            cat_herramientas(descripcion)
          `)?.eq("cat_estatus.clave", "en_progreso");
        
          

          //console.log("LINEAS RAW:", lineasRaw);
          //console.log("ERROR SUPABASE:", error);

        if (fechaInicioISO) query = query?.gte("created_at", fechaInicioISO);
        if (fechaFinISO) query = query?.lte("created_at", fechaFinISO);

        const { data: lineasRaw, error } = await query;


        // Filter by cliente in JS
        let lineas = filters?.cliente && filters?.cliente !== "Todos"
          ? lineasRaw?.filter(l => l?.documentos_cliente?.cat_clientes?.nombre === filters?.cliente)
          : lineasRaw;

        if (!lineas?.length) {
          setLots([]);
          setLoading(false);
          return;
        }

        // Get latest proceso per linea from operador_registros
        const lineaIds = lineas?.map(l => l?.id);
        const { data: registrosRaw } = await supabase
          ?.from("operador_registros")
          ?.select("linea_pedido_id, proceso_id, accion, created_at, cat_procesos(nombre)")
          ?.in("linea_pedido_id", lineaIds)
          ?.eq("accion", "inicio");

        // Filter by proceso if needed
        const registros = filters?.proceso && filters?.proceso !== "Todos"
          ? registrosRaw?.filter(r => r?.cat_procesos?.nombre === filters?.proceso)
          : registrosRaw;

        const latestProceso = {};
        registros
          ?.sort((a, b) => new Date(b?.created_at) - new Date(a?.created_at))
          ?.forEach(r => {
            if (!latestProceso?.[r?.linea_pedido_id]) {
              latestProceso[r.linea_pedido_id] = r?.cat_procesos?.nombre || "—";
            }
          });

        // If proceso filter is active, restrict lineas to those with matching proceso
        if (filters?.proceso && filters?.proceso !== "Todos") {
          const matchedLineaIds = new Set(registros?.map(r => r?.linea_pedido_id));
          lineas = lineas?.filter(l => matchedLineaIds?.has(l?.id));
        }

        const mapped = lineas?.map(l => ({
          id: l?.id,
          id_lote: l?.lote_id || l?.id?.slice(0, 8),
          odc: l?.documentos_cliente?.documento_id || "—",
          cliente: l?.documentos_cliente?.cat_clientes?.nombre || "—",
          numeroParte: l?.numero_parte || "—",
          herramienta: l?.cat_herramientas?.descripcion || "—",
          herramienta_id: l?.herramienta_id || null,
          proceso: latestProceso?.[l?.id] || "Sin proceso",
          cantidad: l?.cantidad || 0,
          estado: l?.cat_estatus?.clave || "En Proceso",
          prioridad: l?.prioridad || "media",
          createdAt: l?.created_at,
        }));

        setLots(mapped);
      } catch (err) {
        console.error("ActiveLotsTable error:", err);
        setLots([]);
      } finally {
        setLoading(false);
      }
    }
    fetchLots();
    setPage(0);
    
  }, [refreshCount, filters]);



  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  // Map filter states
  const filterMap = {
    en_proceso: ["en_progreso", "en_proceso"],
    retrasado: ["alta"],
  };

  const filtered = filterEstado
    ? lots?.filter(l => {
        if (filterEstado === "en_proceso") return l?.estado === "en_progreso" || l?.estado === "en_proceso";
        if (filterEstado === "retrasado") return l?.prioridad === "alta";
        return l?.estado === filterEstado;
      })
    : lots;

  const sorted = [...filtered]?.sort((a, b) => {
    const va = a?.[sortField] || "";
    const vb = b?.[sortField] || "";
    return sortDir === "asc" ? String(va)?.localeCompare(String(vb)) : String(vb)?.localeCompare(String(va));
  });
  const totalPages = Math.ceil(sorted?.length / PAGE_SIZE);
  const paginated = sorted?.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const SortIcon = ({ field }) => (
    <Icon
      name={sortField === field ? (sortDir === "asc" ? "ChevronUp" : "ChevronDown") : "ChevronsUpDown"}
      size={13}
      strokeWidth={2}
      className="text-[var(--color-text-secondary)]"
    />
  );

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 md:px-5 py-4 border-b border-[var(--color-border)]">
        <div>
          <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Lotes Activos</h3>
          <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">
            {loading ? "Cargando…" : `${filtered?.length} lotes en producción`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!loading && (
            <span className="font-data text-xs text-[var(--color-text-secondary)] hidden sm:block">
              {sorted?.length > 0 ? `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, sorted?.length)} de ${sorted?.length}` : "0 resultados"}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : paginated?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-[var(--color-text-secondary)]">
          <Icon name="Inbox" size={32} strokeWidth={1.5} className="mb-2" />
          <p className="font-caption text-sm">Sin lotes activos</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-muted)]">
                <tr>
                  {[
                    { key: "id_lote", label: "ID Lote" },
                    { key: "cliente", label: "Cliente" },
                    { key: "numeroParte", label: "No. Parte" },
                    { key: "proceso", label: "Proceso Actual" },
                    { key: "cantidad", label: "Cant." },
                    { key: "estado", label: "Estado" },
                    { key: "prioridad", label: "Prioridad" },
                  ]?.map(col => (
                    <th
                      key={col?.key}
                      className="px-4 py-3 text-left font-caption text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider cursor-default hover:text-[var(--color-text-primary)] select-none whitespace-nowrap"
                      onClick={() => handleSort(col?.key)}
                    >
                      <div className="flex items-center gap-1">
                        {col?.label}
                        <SortIcon field={col?.key} />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {paginated?.map((lot) => {
                  const est = ESTADO_CONFIG?.[lot?.estado] || ESTADO_CONFIG?.en_espera;
                  const pri = PRIORIDAD_CONFIG?.[lot?.prioridad] || PRIORIDAD_CONFIG?.media;
                  return (
                    <tr
                      key={lot?.id}
                      className="hover:bg-[var(--color-muted)] transition-colors cursor-default"
                      
                    >
                      <td className="px-4 py-3 font-data text-xs font-medium text-[var(--color-primary)] whitespace-nowrap">{lot?.id_lote}</td>
                      <td className="px-4 py-3 font-caption text-xs text-[var(--color-text-primary)] max-w-[140px]">
                        <span className="line-clamp-1">{lot?.cliente}</span>
                      </td>
                      <td className="px-4 py-3 font-data text-xs text-[var(--color-text-primary)] whitespace-nowrap">{lot?.numeroParte}</td>
                      <td className="px-4 py-3 font-caption text-xs text-[var(--color-text-primary)] whitespace-nowrap">{lot?.proceso}</td>
                      <td className="px-4 py-3 font-data text-xs text-[var(--color-text-primary)] whitespace-nowrap text-right">{lot?.cantidad}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${est?.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${est?.dot}`} />
                          {est?.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-caption text-xs font-semibold ${pri?.color}`}>{pri?.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden divide-y divide-[var(--color-border)]">
            {paginated?.map((lot) => {
              const est = ESTADO_CONFIG?.[lot?.estado] || ESTADO_CONFIG?.en_espera;
              const pri = PRIORIDAD_CONFIG?.[lot?.prioridad] || PRIORIDAD_CONFIG?.media;
              return (
                <div
                  key={lot?.id}
                  className="p-4 hover:bg-[var(--color-muted)] transition-colors cursor-default"

                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-data text-xs font-semibold text-[var(--color-primary)]">{lot?.id_lote}</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${est?.bg}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${est?.dot}`} />
                      {est?.label}
                    </span>
                  </div>
                  <p className="font-caption text-sm font-medium text-[var(--color-text-primary)] line-clamp-1">{lot?.cliente}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                    <span className="font-caption text-xs text-[var(--color-text-secondary)]">Parte: <span className="font-data text-[var(--color-text-primary)]">{lot?.numeroParte}</span></span>
                    <span className="font-caption text-xs text-[var(--color-text-secondary)]">Proceso: <span className="text-[var(--color-text-primary)]">{lot?.proceso}</span></span>
                    <span className={`font-caption text-xs font-semibold ${pri?.color}`}>Prioridad: {pri?.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 md:px-5 py-3 border-t border-[var(--color-border)] bg-[var(--color-muted)]">
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronLeft"
            iconPosition="left"
            disabled={page === 0}
            onClick={() => setPage(p => p - 1)}
          >
            Anterior
          </Button>
          <span className="font-caption text-xs text-[var(--color-text-secondary)]">
            Página {page + 1} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            iconName="ChevronRight"
            iconPosition="right"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(p => p + 1)}
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  );
}