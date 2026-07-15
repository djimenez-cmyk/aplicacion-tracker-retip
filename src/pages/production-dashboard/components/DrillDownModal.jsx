import React, { useState, useEffect } from "react";
import Icon from "components/AppIcon";
import Button from "components/ui/Button";
import { supabase } from "../../../lib/supabase";

const ESTADO_CONFIG = {
  en_proceso: { label: "En Proceso", bg: "bg-blue-100 text-blue-700" },
  retrasado: { label: "Retrasado", bg: "bg-red-100 text-red-700" },
  terminado: { label: "Terminado", bg: "bg-green-100 text-green-700" },
  en_progreso: { label: "En Proceso", bg: "bg-blue-100 text-blue-700" },
  completado: { label: "Completado", bg: "bg-green-100 text-green-700" },
  en_espera: { label: "En Espera", bg: "bg-amber-100 text-amber-700" },
};

export default function DrillDownModal({ lot, onClose }) {
  const [routeSteps, setRouteSteps] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    if (!lot) return;
    async function fetchRoute() {
      setLoadingRoute(true);
      try {
        // 1. Get process route for this tool ordered by orden
        let steps = [];
        if (lot?.herramienta_id) {
          const { data: hpData } = await supabase
            ?.from("herramienta_procesos")
            ?.select("orden, proceso_id, cat_procesos(id, nombre, tipo)")
            ?.eq("herramienta_id", lot?.herramienta_id)
            ?.order("orden", { ascending: true });
          steps = hpData || [];
        }

        if (!steps?.length) {
          setRouteSteps([]);
          setLoadingRoute(false);
          return;
        }

        // 2. Get operator records for this linea_pedido to determine progress
        const { data: registros } = await supabase
          ?.from("operador_registros")
          ?.select("proceso_id, accion, created_at")
          ?.eq("linea_pedido_id", lot?.id)
          ?.order("created_at", { ascending: true });

        // Build a map: proceso_id -> { hasInicio, hasTermino }
        const procesoStatus = {};
        registros?.forEach(r => {
          if (!procesoStatus?.[r?.proceso_id]) {
            procesoStatus[r.proceso_id] = { hasInicio: false, hasTermino: false };
          }
          if (r?.accion === "inicio") procesoStatus[r.proceso_id].hasInicio = true;
          if (r?.accion === "termino") procesoStatus[r.proceso_id].hasTermino = true;
        });

        // Determine step states: terminado → en_proceso → pendiente
        // A step is "terminado" if it has a termino record
        // A step is "en_proceso" if it has inicio but no termino
        // A step is "pendiente" otherwise
        // Only the first non-terminado step can be "en_proceso"
        let foundActive = false;
        const mapped = steps?.map((s, i) => {
          const pid = s?.cat_procesos?.id;
          const status = procesoStatus?.[pid];
          let estado = "pendiente";
          if (status?.hasTermino) {
            estado = "terminado";
          } else if (!foundActive && status?.hasInicio) {
            estado = "en_proceso";
            foundActive = true;
          } else if (!foundActive && !status?.hasInicio && !status?.hasTermino) {
            // Check if all previous are terminado — if so this is the next pending
            // (already handled by foundActive flag)
          }
          return {
            proceso: s?.cat_procesos?.nombre || "—",
            tipo: s?.cat_procesos?.tipo || "Interno",
            orden: s?.orden,
            estado,
          };
        });

        setRouteSteps(mapped);
      } catch (err) {
        console.error("DrillDownModal route fetch error:", err);
        setRouteSteps([]);
      } finally {
        setLoadingRoute(false);
      }
    }
    fetchRoute();
  }, [lot?.id, lot?.herramienta_id]);

  if (!lot) return null;
  const est = ESTADO_CONFIG?.[lot?.estado] || ESTADO_CONFIG?.en_proceso;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--color-card)] rounded-xl shadow-2xl border border-[var(--color-border)] w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e?.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-[var(--color-border)]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-data text-sm font-bold text-[var(--color-primary)]">{lot?.id_lote}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${est?.bg}`}>{est?.label}</span>
            </div>
            <p className="font-heading font-semibold text-base text-[var(--color-text-primary)]">{lot?.herramienta}</p>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">{lot?.cliente}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[var(--color-muted)] transition-colors"
          >
            <Icon name="X" size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Details */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "No. Parte", value: lot?.numeroParte, mono: true },
              { label: "ODC", value: lot?.odc, mono: true },
              { label: "Cantidad", value: lot?.cantidad, mono: true },
              { label: "Proceso Actual", value: lot?.proceso },
            ]?.map(item => (
              <div key={item?.label} className="bg-[var(--color-muted)] rounded-lg p-3">
                <p className="font-caption text-[10px] text-[var(--color-text-secondary)] uppercase tracking-wider mb-0.5">{item?.label}</p>
                <p className={`text-sm font-semibold text-[var(--color-text-primary)] ${item?.mono ? "font-data" : "font-caption"}`}>{item?.value}</p>
              </div>
            ))}
          </div>

          {/* Route */}
          <div>
            <h4 className="font-caption text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">Ruta de Proceso</h4>

            {loadingRoute ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : routeSteps?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-[var(--color-text-secondary)]">
                <Icon name="GitBranch" size={24} strokeWidth={1.5} className="mb-2" />
                <p className="font-caption text-xs">Sin ruta de proceso asignada</p>
              </div>
            ) : (
              <div className="space-y-2">
                {routeSteps?.map((step, i) => {
                  const isActive = step?.estado === "en_proceso";
                  const isDone = step?.estado === "terminado";
                  const isExterno = step?.tipo === "Externo";
                  return (
                    <div
                      key={`${step?.proceso}-${i}`}
                      className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                        isActive
                          ? "border-blue-300 bg-blue-50"
                          : isDone
                          ? "border-green-200 bg-green-50" :"border-[var(--color-border)] bg-[var(--color-muted)]"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                          isActive ? "bg-blue-500" : isDone ? "bg-green-500" : "bg-[var(--color-border)]"
                        }`}
                      >
                        {isDone ? (
                          <Icon name="Check" size={13} color="white" strokeWidth={2.5} />
                        ) : isActive ? (
                          <Icon name="Play" size={12} color="white" strokeWidth={2.5} />
                        ) : (
                          <span className="font-data text-xs text-[var(--color-text-secondary)]">{i + 1}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`font-caption text-sm font-medium ${
                            isActive ? "text-blue-700" : isDone ? "text-green-700" : "text-[var(--color-text-secondary)]"
                          }`}
                        >
                          {step?.proceso}
                        </p>
                        {isExterno && (
                          <span className="font-caption text-[10px] text-amber-600 font-medium">Externo</span>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        {isDone && (
                          <span className="font-caption text-[10px] text-green-600 font-medium">Terminado</span>
                        )}
                        {isActive && (
                          <span className="font-caption text-[10px] text-blue-600 font-medium">En Proceso</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 pb-5">
          <Button variant="outline" fullWidth onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}