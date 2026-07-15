import React, { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { supabase } from "../../../lib/supabase";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload?.length) {
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3 shadow-lg">
        <p className="font-caption font-semibold text-sm text-[var(--color-text-primary)] mb-1">{label}</p>
        {payload?.map((p) => (
          <p key={p?.name} className="font-caption text-xs" style={{ color: p?.color }}>
            {p?.name}: <span className="font-semibold">{p?.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function MachineProductivityChart({ refreshCount, filters }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const fechaInicioISO = filters?.fechaInicio ? new Date(filters.fechaInicio + "T00:00:00")?.toISOString() : null;
        const fechaFinISO = filters?.fechaFin ? new Date(filters.fechaFin + "T23:59:59")?.toISOString() : null;

        // Fetch operador_registros grouped by proceso
        let query = supabase?.from("operador_registros")?.select("accion, piezas_buenas, piezas_scrap, proceso_id, cat_procesos(nombre), created_at");
        if (fechaInicioISO) query = query?.gte("created_at", fechaInicioISO);
        if (fechaFinISO) query = query?.lte("created_at", fechaFinISO);

        const { data: registrosRaw } = await query;

        const registros = filters?.proceso && filters?.proceso !== "Todos"
          ? registrosRaw?.filter(r => r?.cat_procesos?.nombre === filters?.proceso)
          : registrosRaw;

        if (!registros?.length) {
          setData([]);
          setLoading(false);
          return;
        }

        const byProceso = {};
        registros?.forEach(r => {
          const nombre = r?.cat_procesos?.nombre || "Sin proceso";
          if (!byProceso?.[nombre]) {
            byProceso[nombre] = { proceso: nombre, piezasBuenas: 0, piezasScrap: 0, terminos: 0 };
          }
          if (r?.accion === "termino") {
            byProceso[nombre].terminos += 1;
            byProceso[nombre].piezasBuenas += r?.piezas_buenas || 0;
            byProceso[nombre].piezasScrap += r?.piezas_scrap || 0;
          }
        });

        const chartData = Object.values(byProceso)
          ?.filter(d => d?.terminos > 0)
          ?.sort((a, b) => b?.piezasBuenas - a?.piezasBuenas)
          ?.slice(0, 7)
          ?.map(d => ({
            proceso: d?.proceso?.length > 12 ? d?.proceso?.slice(0, 12) + "…" : d?.proceso,
            "Piezas Buenas": d?.piezasBuenas,
            "Piezas Scrap": d?.piezasScrap,
          }));

        setData(chartData);
      } catch (err) {
        console.error("MachineProductivityChart error:", err);
        setData([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [refreshCount, filters]);

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4 md:p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Producción por Proceso</h3>
          <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">Piezas buenas vs scrap por proceso</p>
        </div>
      </div>
      {loading ? (
        <div className="w-full h-56 md:h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data?.length === 0 ? (
        <div className="w-full h-56 md:h-64 flex flex-col items-center justify-center text-[var(--color-text-secondary)]">
          <span className="text-3xl mb-2">📊</span>
          <p className="font-caption text-sm">Sin datos para los filtros seleccionados</p>
        </div>
      ) : (
        <div className="w-full h-56 md:h-64" aria-label="Gráfica de producción por proceso">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="proceso" tick={{ fontSize: 10, fontFamily: "var(--font-caption)" }} />
              <YAxis tick={{ fontSize: 11, fontFamily: "var(--font-caption)" }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: "var(--font-caption)" }} />
              <Bar dataKey="Piezas Buenas" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Piezas Scrap" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}