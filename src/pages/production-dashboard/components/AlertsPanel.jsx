import React, { useState, useEffect } from "react";
import Icon from "components/AppIcon";
import { supabase } from "../../../lib/supabase";

const TYPE_CONFIG = {
  critical: { bg: "bg-red-50 border-red-200", icon: "text-red-600", badge: "bg-red-100 text-red-700", label: "Crítico", borderLeft: "border-l-red-500" },
  warning: { bg: "bg-amber-50 border-amber-200", icon: "text-amber-600", badge: "bg-amber-100 text-amber-700", label: "Advertencia", borderLeft: "border-l-amber-500" },
  info: { bg: "bg-blue-50 border-blue-200", icon: "text-blue-600", badge: "bg-blue-100 text-blue-700", label: "Info", borderLeft: "border-l-blue-500" },
};

export default function AlertsPanel({ refreshCount }) {
  const [alerts, setAlerts] = useState([]);
  const [collapsed, setCollapsed] = useState(false);
  const [dismissed, setDismissed] = useState(new Set());

  useEffect(() => {
    async function fetchAlerts() {
      try {
        const generated = [];

        // 1. Lineas en progreso con prioridad alta → critical alerts
        const { data: lineasAlta } = await supabase?.from("lineas_pedido")?.select("id, numero_parte, prioridad, estatus, documentos_cliente(numero_odc, cat_clientes(nombre))")?.eq("estatus", "en_progreso")?.eq("prioridad", "alta")?.limit(5);

        lineasAlta?.forEach(l => {
          generated?.push({
            id: `alta-${l?.id}`,
            type: "critical",
            icon: "AlertOctagon",
            title: `Línea ${l?.numero_parte} con prioridad alta`,
            detail: `ODC: ${l?.documentos_cliente?.numero_odc || "—"} — Cliente: ${l?.documentos_cliente?.cat_clientes?.nombre || "—"}`,
            time: new Date()?.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
          });
        });

        // 2. Procesos con scrap registrado hoy → warning
        const todayStart = new Date();
        todayStart?.setHours(0, 0, 0, 0);
        const { data: scrapHoy } = await supabase?.from("operador_registros")?.select("lote_id, piezas_scrap, cat_procesos(nombre)")?.gt("piezas_scrap", 0)?.gte("created_at", todayStart?.toISOString())?.limit(3);

        scrapHoy?.forEach(r => {
          generated?.push({
            id: `scrap-${r?.lote_id}-${r?.cat_procesos?.nombre}`,
            type: "warning",
            icon: "AlertTriangle",
            title: `Scrap detectado en lote ${r?.lote_id}`,
            detail: `Proceso: ${r?.cat_procesos?.nombre || "—"} — ${r?.piezas_scrap} piezas rechazadas`,
            time: new Date()?.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
          });
        });

        // 3. Ordenes externas abiertas → info
        const { data: ordenesAbiertas } = await supabase?.from("ordenes_externas")?.select("id, numero_orden, cat_procesos(nombre)")?.eq("estado", "abierta")?.limit(3);

        ordenesAbiertas?.forEach(o => {
          generated?.push({
            id: `ext-${o?.id}`,
            type: "info",
            icon: "Info",
            title: `Orden externa ${o?.numero_orden} pendiente de recepción`,
            detail: `Proceso: ${o?.cat_procesos?.nombre || "—"} — Esperando confirmación`,
            time: new Date()?.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
          });
        });

        // 4. Lineas completadas hoy → info
        const { data: completadasHoy } = await supabase?.from("lineas_pedido")?.select("id, numero_parte, documentos_cliente(numero_odc)")?.eq("estatus", "completado")?.gte("updated_at", todayStart?.toISOString())?.limit(2);

        completadasHoy?.forEach(l => {
          generated?.push({
            id: `done-${l?.id}`,
            type: "info",
            icon: "CheckCircle2",
            title: `Línea ${l?.numero_parte} completada`,
            detail: `ODC: ${l?.documentos_cliente?.numero_odc || "—"} — Lista para cierre`,
            time: new Date()?.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
          });
        });

        setAlerts(generated?.filter(a => !dismissed?.has(a?.id)));
      } catch (err) {
        console.error("AlertsPanel error:", err);
      }
    }
    fetchAlerts();
  }, [refreshCount]);

  const visibleAlerts = alerts?.filter(a => !dismissed?.has(a?.id));
  const dismiss = (id) => setDismissed(prev => new Set([...prev, id]));
  const criticalCount = visibleAlerts?.filter(a => a?.type === "critical")?.length;

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 md:px-5 py-4 border-b border-[var(--color-border)] hover:bg-[var(--color-muted)] transition-colors"
        onClick={() => setCollapsed(c => !c)}
        style={{ minHeight: "56px" }}
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <Icon name="Bell" size={18} strokeWidth={2} className="text-[var(--color-text-primary)]" />
            {criticalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {criticalCount}
              </span>
            )}
          </div>
          <div className="text-left">
            <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Alertas Activas</h3>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">{visibleAlerts?.length} alertas — {criticalCount} críticas</p>
          </div>
        </div>
        <Icon name={collapsed ? "ChevronDown" : "ChevronUp"} size={18} strokeWidth={2} className="text-[var(--color-text-secondary)]" />
      </button>
      {!collapsed && (
        <div className="divide-y divide-[var(--color-border)] max-h-72 overflow-y-auto">
          {visibleAlerts?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-[var(--color-text-secondary)]">
              <Icon name="CheckCircle2" size={32} strokeWidth={1.5} className="text-green-500 mb-2" />
              <p className="font-caption text-sm">Sin alertas activas</p>
            </div>
          ) : (
            visibleAlerts?.map((alert) => {
              const cfg = TYPE_CONFIG?.[alert?.type];
              return (
                <div key={alert?.id} className={`flex items-start gap-3 px-4 py-3 ${cfg?.bg} border-l-4 ${cfg?.borderLeft}`}>
                  <Icon name={alert?.icon} size={18} strokeWidth={2} className={`${cfg?.icon} flex-shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${cfg?.badge}`}>{cfg?.label}</span>
                      <span className="font-data text-[10px] text-[var(--color-text-secondary)]">{alert?.time}</span>
                    </div>
                    <p className="font-caption text-sm font-medium text-[var(--color-text-primary)] line-clamp-1">{alert?.title}</p>
                    <p className="font-caption text-xs text-[var(--color-text-secondary)] line-clamp-1">{alert?.detail}</p>
                  </div>
                  <button
                    onClick={() => dismiss(alert?.id)}
                    className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded hover:bg-black/10 transition-colors"
                    aria-label="Descartar alerta"
                  >
                    <Icon name="X" size={13} strokeWidth={2.5} className="text-[var(--color-text-secondary)]" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}