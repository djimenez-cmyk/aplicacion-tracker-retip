import React, { useState, useEffect, useCallback } from "react";
import TopNavigation from "components/ui/TopNavigation";
import QuickActionToolbar from "components/ui/QuickActionToolbar";
import Icon from "components/AppIcon";
import Button from "components/ui/Button";
import { supabase } from "../../lib/supabase";

import KPICard from "./components/KPICard";
import MachineProductivityChart from "./components/MachineProductivityChart";
import ScrapByProcessChart from "./components/ScrapByProcessChart";
import TimeComparisonChart from "./components/TimeComparisonChart";
import ActiveLotsTable from "./components/ActiveLotsTable";
import AlertsPanel from "./components/AlertsPanel";
import DrillDownModal from "./components/DrillDownModal";
import FilterBar from "./components/FilterBar";

function getTimeString() {
  return new Date()?.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function useDashboardData(refreshCount, filters) {
  const [kpis, setKpis] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const fechaInicioISO = filters?.fechaInicio ? new Date(filters.fechaInicio + "T00:00:00")?.toISOString() : null;
        const fechaFinISO = filters?.fechaFin ? new Date(filters.fechaFin + "T23:59:59")?.toISOString() : null;

        // ── 1. Lotes registro (estado de lotes) ──────────────────────────────
        let lotesQuery = supabase?.from("lineas_pedido")?.select("id, lote_id, cat_estatus(clave),documentos_cliente(cat_clientes(id,nombre)), created_at, cat_prioridades(id,nombre)");

        if (fechaInicioISO) lotesQuery = lotesQuery?.gte("created_at", fechaInicioISO);
        if (fechaFinISO) lotesQuery = lotesQuery?.lte("created_at", fechaFinISO);
        if (filters?.cliente && filters?.cliente !== "Todos") {
          lotesQuery = lotesQuery?.eq("documentos_cliente.cat_clientes.nombre", filters?.cliente);
        }
        const { data: lotes,error } = await lotesQuery;
        //console.log(filters);
        //console.log(lotes);
        if (error) {
          console.error("Error en la consulta:", error);
        } else {
          //console.log(lotes);
        }
        const lotesActivos = lotes?.filter(l => l?.cat_estatus.clave === "en_progreso")?.length || 0;
        const lotesEnEspera = lotes?.filter(l => l?.cat_estatus.clave === "en_espera")?.length || 0;
        const lotesTerminados = lotes?.filter(l => l?.cat_estatus.clave === "completado")?.length || 0;
        const lotesRechazados = lotes?.filter(l => l?.cat_estatus.clave === "cancelado")?.length || 0;
        const totalLotes = lotes?.length || 0;
        const lotesAltaPrioridad = lotes?.filter(l => l?.cat_prioridades.clave === "alta" && l?.cat_estatus.clave === "en_progreso")?.length || 0;

        // ── 2. Operador registros (producción y scrap) ────────────────────────
        let registrosQuery = supabase
          ?.from("operador_registros")
          ?.select("id, accion, piezas_buenas, piezas_scrap, duracion_segundos, proceso_id, lote_id, linea_pedido_id, created_at, cat_procesos(nombre)");
        if (fechaInicioISO) registrosQuery = registrosQuery?.gte("created_at", fechaInicioISO);
        if (fechaFinISO) registrosQuery = registrosQuery?.lte("created_at", fechaFinISO);
        const { data: registrosRaw } = await registrosQuery;

        const registros = filters?.proceso && filters?.proceso !== "Todos"
          ? registrosRaw?.filter(r => r?.cat_procesos?.nombre === filters?.proceso)
          : registrosRaw;

        // Piezas producidas (buenas) en registros de termino
        const terminosReg = registros?.filter(r => r?.accion === "termino") || [];
        const piezasProducidas = terminosReg?.reduce((s, r) => s + (r?.piezas_buenas || 0), 0);

        // Scrap total
        const piezasScrap = registros?.reduce((s, r) => s + (r?.piezas_scrap || 0), 0) || 0;
        const totalPiezas = piezasProducidas + piezasScrap;
        const scrapPct = totalPiezas > 0 ? ((piezasScrap / totalPiezas) * 100)?.toFixed(1) : "0.0";

        // Tiempo promedio por proceso (en horas)
        const terminosConDuracion = terminosReg?.filter(r => r?.duracion_segundos > 0);
        const avgSegundos = terminosConDuracion?.length > 0
          ? terminosConDuracion?.reduce((s, r) => s + (r?.duracion_segundos || 0), 0) / terminosConDuracion?.length
          : 0;
        const avgHoras = (avgSegundos / 3600)?.toFixed(1);

        // Eficiencia: lotes terminados / total lotes (excluyendo rechazados)
        const lotesValidos = totalLotes - lotesRechazados;
        const eficiencia = lotesValidos > 0 ? Math.round((lotesTerminados / lotesValidos) * 100) : 0;

        // ── 3. Órdenes externas pendientes ────────────────────────────────────
        const { data: ordenesAbiertas } = await supabase
          ?.from("ordenes_externas")
          ?.select("id, estado")
          ?.eq("estado", "abierta");
        const ordenesPendientes = ordenesAbiertas?.length || 0;

        // ── 4. Lineas pedido (ODCs) ───────────────────────────────────────────
        let lineasQuery = supabase
          ?.from("lineas_pedido")
          ?.select("id, estatus, documentos_cliente(numero_odc, cat_clientes(nombre))");
        if (filters?.estado && filters?.estado !== "Todos") {
          if (filters?.estado === "en_proceso") lineasQuery = lineasQuery?.eq("estatus", "en_progreso");
          else if (filters?.estado === "terminado") lineasQuery = lineasQuery?.eq("estatus", "completado");
          else lineasQuery = lineasQuery?.eq("estatus", filters?.estado);
        }
        const { data: lineasRaw } = await lineasQuery;
        const lineas = filters?.cliente && filters?.cliente !== "Todos"
          ? lineasRaw?.filter(l => l?.documentos_cliente?.cat_clientes?.nombre === filters?.cliente)
          : lineasRaw;
        const lineasCompletadas = lineas?.filter(l => l?.estatus === "completado")?.length || 0;
        const lineasEnProgreso = lineas?.filter(l => l?.estatus === "en_progreso")?.length || 0;

        // ── 5. Operadores activos ─────────────────────────────────────────────
        const { data: usuarios } = await supabase?.from("cat_usuarios")?.select("id, estado");
        const totalUsuarios = usuarios?.length || 0;
        const usuariosActivos = usuarios?.filter(u => u?.estado)?.length || 0;

        // ── KPI Cards ─────────────────────────────────────────────────────────
        setKpis([
          {
            id: "lotes_activos",
            title: "Lotes en Proceso",
            value: String(lotesActivos),
            subtitle: `${lotesEnEspera} en espera · ${totalLotes} total`,
            icon: "Layers",
            color: "blue",
            trend: null,
            trendLabel: "lotes activos",
          },
          {
            id: "lotes_terminados",
            title: "Lotes Terminados",
            value: String(lotesTerminados),
            subtitle: `${lotesRechazados} rechazados en el período`,
            icon: "CheckCircle2",
            color: "green",
            trend: null,
            trendLabel: "completados",
          },
          {
            id: "piezas_producidas",
            title: "Piezas Producidas",
            value: piezasProducidas?.toLocaleString("es-MX"),
            subtitle: `${terminosReg?.length} registros de término`,
            icon: "Package",
            color: "blue",
            trend: null,
            trendLabel: "piezas buenas",
          },
          {
            id: "scrap",
            title: "Scrap Total",
            value: `${piezasScrap} pzs`,
            subtitle: `${scrapPct}% del total producido`,
            icon: "Trash2",
            color: "red",
            trend: null,
            trendLabel: "piezas rechazadas",
          },
          {
            id: "tiempo_promedio",
            title: "Tiempo Promedio",
            value: `${avgHoras}h`,
            subtitle: `${terminosConDuracion?.length} procesos con duración`,
            icon: "Clock",
            color: "amber",
            trend: null,
            trendLabel: "por proceso",
          },
          {
            id: "ordenes_externas",
            title: "Órdenes Externas",
            value: String(ordenesPendientes),
            subtitle: "Pendientes de recepción",
            icon: "Truck",
            color: ordenesPendientes > 0 ? "red" : "purple",
            trend: null,
            trendLabel: "sin cerrar",
          },
        ]);

        setSummary({
          lotesActivos,
          lotesTerminados,
          lotesEnEspera,
          piezasProducidas,
          piezasScrap,
          eficiencia,
          usuariosActivos,
          totalUsuarios,
          lineasCompletadas,
          lineasEnProgreso,
          ordenesPendientes,
          lotesAltaPrioridad,
        });
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [refreshCount, filters]);

  return { kpis, summary, loading };
}

export default function ProductionDashboard() {
  const today = new Date()?.toISOString()?.slice(0, 10);
  const [filters, setFilters] = useState({
    fechaInicio: null,
    fechaFin: null,
    cliente: "Todos",
    proceso: "Todos",
    estado: "Todos",
  });
  const [clientes, setClientes] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [lastRefresh, setLastRefresh] = useState(getTimeString());
  const [selectedLot, setSelectedLot] = useState(null);
  const [kpiFilter, setKpiFilter] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [autoRefreshCount, setAutoRefreshCount] = useState(0);

  const { kpis, summary, loading } = useDashboardData(autoRefreshCount, filters);

  // Load filter options from DB
  useEffect(() => {
    async function loadOptions() {
      const { data: clientesData } = await supabase?.from("cat_clientes")?.select("nombre")?.order("nombre");
      const { data: procesosData } = await supabase?.from("cat_procesos")?.select("nombre")?.order("nombre");
      setClientes(["Todos", ...(clientesData?.map(c => c?.nombre) || [])]);
      setProcesos(["Todos", ...(procesosData?.map(p => p?.nombre) || [])]);
    }
    loadOptions();
  }, []);

  const handleRefresh = useCallback(() => {
    setLastRefresh(getTimeString());
    setAutoRefreshCount(c => c + 1);
  }, []);

  const handleFiltersChange = useCallback((newFilters) => {
    setFilters(newFilters);
    setKpiFilter(null);
    setAutoRefreshCount(c => c + 1);
  }, []);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(handleRefresh, 30000);
    return () => clearInterval(interval);
  }, [handleRefresh]);

  const handleExport = async () => {
    setExportLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setExportLoading(false);
    alert("Reporte exportado exitosamente.");
  };

  const handleKPIClick = (kpiId) => {
    setKpiFilter(prev => prev === kpiId ? null : kpiId);
  };

  // Merge KPI filter into estado filter for table
  const tableFilterEstado = kpiFilter === "lotes_activos" ? "en_proceso"
    : kpiFilter === "lotes_terminados" ? "terminado"
    : filters?.estado !== "Todos"
    ? filters?.estado
    : null;

  const displayKpis = kpis || [];

  const summaryItems = [
    {
      label: "Lotes activos",
      value: loading ? "…" : String(summary?.lotesActivos ?? 0),
      icon: "Layers",
      color: "text-blue-600",
    },
    {
      label: "Piezas producidas",
      value: loading ? "…" : (summary?.piezasProducidas ?? 0)?.toLocaleString("es-MX"),
      icon: "Package",
      color: "text-green-600",
    },
    {
      label: "Eficiencia de lotes",
      value: loading ? "…" : `${summary?.eficiencia ?? 0}%`,
      icon: "TrendingUp",
      color: "text-purple-600",
    },
    {
      label: "Operadores activos",
      value: loading ? "…" : `${summary?.usuariosActivos ?? 0} / ${summary?.totalUsuarios ?? 0}`,
      icon: "Users",
      color: "text-amber-600",
    },
    {
      label: "Líneas en progreso",
      value: loading ? "…" : String(summary?.lineasEnProgreso ?? 0),
      icon: "Activity",
      color: "text-blue-600",
    },
    {
      label: "Alta prioridad activa",
      value: loading ? "…" : String(summary?.lotesAltaPrioridad ?? 0),
      icon: "AlertTriangle",
      color: "text-red-600",
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      <div className="pt-[60px]">
        <div className="pt-[44px]">
          <QuickActionToolbar />

          <main className="px-4 md:px-6 lg:px-8 py-4 md:py-6 max-w-[1600px] mx-auto">

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h1 className="font-heading font-bold text-xl md:text-2xl text-[var(--color-text-primary)]">
                  Dashboard de Producción
                </h1>
                <p className="font-caption text-xs md:text-sm text-[var(--color-text-secondary)] mt-0.5">
                  {new Date()?.toLocaleDateString("es-MX", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="font-caption text-xs text-green-700 font-medium">En Vivo</span>
                </div>
                {/*
                <Button
                  variant="outline"
                  size="sm"
                  iconName="Download"
                  iconPosition="left"
                  loading={exportLoading}
                  onClick={handleExport}
                >
                  Exportar Excel
                </Button>
                */}
              </div>
            </div>

            {/* Filter Bar */}
            <div className="mb-5">
              <FilterBar
                filters={filters}
                onChange={handleFiltersChange}
                onExport={handleExport}
                lastRefresh={lastRefresh}
                onRefresh={handleRefresh}
                clientes={clientes}
                procesos={procesos}
              />
            </div>

            {/* KPI Filter chip */}
            {kpiFilter && (
              <div className="mb-3 flex items-center gap-2">
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">Filtrando por KPI:</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {displayKpis?.find(k => k?.id === kpiFilter)?.title}
                  <button onClick={() => setKpiFilter(null)} className="hover:text-blue-900">
                    <Icon name="X" size={11} strokeWidth={2.5} />
                  </button>
                </span>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4 mb-5">
              {loading
                ? Array.from({ length: 6 })?.map((_, i) => (
                    <div key={i} className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4 md:p-5 shadow-sm animate-pulse h-28" />
                  ))
                : displayKpis?.map((kpi) => (
                    <KPICard
                      key={kpi?.id}
                      {...kpi}
                      onClick={() => handleKPIClick(kpi?.id)}
                    />
                  ))
              }
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 mb-5">
              <MachineProductivityChart refreshCount={autoRefreshCount} filters={filters} />
              <ScrapByProcessChart refreshCount={autoRefreshCount} filters={filters} />
              <TimeComparisonChart refreshCount={autoRefreshCount} filters={filters} />
            </div>

            {/* Bottom Section: Table + Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
              <div className="lg:col-span-2">
                <ActiveLotsTable
                  filterEstado={tableFilterEstado}
                  onDrillDown={setSelectedLot}
                  refreshCount={autoRefreshCount}
                  filters={filters}
                />
              </div>

              <div className="lg:col-span-1">
                <AlertsPanel refreshCount={autoRefreshCount} />

                {/* Quick Stats 
                <div className="mt-4 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4 shadow-sm">
                  <h3 className="font-heading font-semibold text-sm text-[var(--color-text-primary)] mb-3">Resumen del Turno</h3>
                  <div className="space-y-2.5">
                    {summaryItems?.map(item => (
                      <div key={item?.label} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon name={item?.icon} size={14} strokeWidth={2} className={item?.color} />
                          <span className="font-caption text-xs text-[var(--color-text-secondary)] truncate">{item?.label}</span>
                        </div>
                        <span className="font-data text-sm font-semibold text-[var(--color-text-primary)] whitespace-nowrap">{item?.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                */}
              </div>
            </div>

          </main>
        </div>
      </div>
      {selectedLot && (
        <DrillDownModal lot={selectedLot} onClose={() => setSelectedLot(null)} />
      )}
    </div>
  );
}