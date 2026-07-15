import React, { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import { supabase } from "../../../lib/supabase";

const COLORS = ["#F59E0B", "#10B981", "#DC2626", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6"];

const CustomTooltip = ({ active, payload, label, chartData }) => {
  if (active && payload && payload?.length) {
    const entry = chartData?.find(d => d?.proceso === label);
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3 shadow-lg">
        <p className="font-caption font-semibold text-sm text-[var(--color-text-primary)] mb-1">{label}</p>
        <p className="font-caption text-xs text-red-600">Scrap %: <span className="font-semibold">{payload?.[0]?.value}%</span></p>
        <p className="font-caption text-xs text-[var(--color-text-secondary)]">Piezas scrap: <span className="font-semibold">{entry?.piezas}</span></p>
      </div>
    );
  }
  return null;
};

export default function ScrapByProcessChart({ refreshCount, filters }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const fechaInicioISO = filters?.fechaInicio ? new Date(filters.fechaInicio + "T00:00:00")?.toISOString() : null;
        const fechaFinISO = filters?.fechaFin ? new Date(filters.fechaFin + "T23:59:59")?.toISOString() : null;

        let query = supabase?.from("operador_registros")?.select("accion, piezas_buenas, piezas_scrap, proceso_id, cat_procesos(nombre)");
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
            byProceso[nombre] = { proceso: nombre, totalBuenas: 0, totalScrap: 0 };
          }
          byProceso[nombre].totalBuenas += r?.piezas_buenas || 0;
          byProceso[nombre].totalScrap += r?.piezas_scrap || 0;
        });

        const chartData = Object.values(byProceso)
          ?.filter(d => d?.totalScrap > 0 || d?.totalBuenas > 0)
          ?.map(d => {
            const total = d?.totalBuenas + d?.totalScrap;
            const scrapPct = total > 0 ? parseFloat(((d?.totalScrap / total) * 100)?.toFixed(1)) : 0;
            return {
              proceso: d?.proceso?.length > 12 ? d?.proceso?.slice(0, 12) + "…" : d?.proceso,
              scrap: scrapPct,
              piezas: d?.totalScrap,
            };
          })
          ?.filter(d => d?.scrap > 0)
          ?.sort((a, b) => b?.scrap - a?.scrap)
          ?.slice(0, 7);

        setData(chartData);
      } catch (err) {
        console.error("ScrapByProcessChart error:", err);
        setData([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [refreshCount, filters]);

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4 md:p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Scrap por Proceso</h3>
        <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">Porcentaje de scrap acumulado por proceso</p>
      </div>
      {loading ? (
        <div className="w-full h-56 md:h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data?.length === 0 ? (
        <div className="w-full h-56 md:h-64 flex flex-col items-center justify-center text-[var(--color-text-secondary)]">
          <span className="text-3xl mb-2">✅</span>
          <p className="font-caption text-sm">Sin scrap en el período seleccionado</p>
        </div>
      ) : (
        <div className="w-full h-56 md:h-64" aria-label="Gráfica de scrap por proceso">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="proceso" tick={{ fontSize: 10, fontFamily: "var(--font-caption)" }} />
              <YAxis tick={{ fontSize: 11, fontFamily: "var(--font-caption)" }} unit="%" />
              <Tooltip content={<CustomTooltip chartData={data} />} />
              <Bar dataKey="scrap" name="Scrap %" radius={[4, 4, 0, 0]}>
                {data?.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS?.[index % COLORS?.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}