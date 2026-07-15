import React, { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { supabase } from "../../../lib/supabase";

const ESTADO_COLORS = {
  "En Espera": "#F59E0B",
  "En Progreso": "#3B82F6",
  "Terminado": "#10B981",
  "Rechazado": "#EF4444",
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload?.length) {
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3 shadow-lg">
        <p className="font-caption font-semibold text-sm text-[var(--color-text-primary)] mb-1">{label}</p>
        {payload?.map((p) => (
          <p key={p?.name} className="font-caption text-xs" style={{ color: p?.color }}>
            {p?.name}: <span className="font-semibold">{p?.value} lotes</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function TimeComparisonChart({ refreshCount, filters }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const fechaInicioISO = filters?.fechaInicio ? new Date(filters.fechaInicio + "T00:00:00")?.toISOString() : null;
        const fechaFinISO = filters?.fechaFin ? new Date(filters.fechaFin + "T23:59:59")?.toISOString() : null;

        // Fetch lotes_registro grouped by cliente
        let query = supabase?.from("lineas_pedido")?.select("id, cat_estatus(clave), documentos_cliente(cat_clientes(id,nombre)), created_at");
        if (fechaInicioISO) query = query?.gte("created_at", fechaInicioISO);
        if (fechaFinISO) query = query?.lte("created_at", fechaFinISO);
        if (filters?.cliente && filters?.cliente !== "Todos") {
          query = query?.eq("documentos_cliente.cat_clientes.nombre", filters?.cliente);
        }

        const { data: lotes } = await query;

        if (!lotes?.length) {
          setData([]);
          setLoading(false);
          return;
        }

        // Group by cliente
        const byCliente = {};
        lotes?.forEach(l => {
          const nombre = l?.documentos_cliente.cat_clientes.nombre?.length > 14 ? l?.documentos_cliente.cat_clientes.nombre?.slice(0, 14) + "…" : l?.documentos_cliente.cat_clientes.nombre;
          if (!byCliente?.[nombre]) {
            byCliente[nombre] = { cliente: nombre, "En Espera": 0, "En Progreso": 0, "Completado": 0, "Cancelado": 0 };
          }
          if (l?.cat_estatus.clave === "en_espera") byCliente[nombre]["En Espera"] += 1;
          else if (l?.cat_estatus.clave === "en_progreso") byCliente[nombre]["En Progreso"] += 1;
          else if (l?.cat_estatus.clave === "completado") byCliente[nombre]["Completado"] += 1;
          else if (l?.cat_estatus.clave === "cancelado") byCliente[nombre]["Cancelado"] += 1;
        });

        //console.log(byCliente);

        const chartData = Object.values(byCliente)
          ?.sort((a, b) => (b?.["En Progreso"] + b?.["Completado"]) - (a?.["En Progreso"] + a?.["Completado"]))
          ?.slice(0, 6);

        setData(chartData);
      } catch (err) {
        console.error("TimeComparisonChart error:", err);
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
        <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">Estado de Lotes por Cliente</h3>
        <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">Distribución de estados de lotes por cliente</p>
      </div>
      {loading ? (
        <div className="w-full h-56 md:h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data?.length === 0 ? (
        <div className="w-full h-56 md:h-64 flex flex-col items-center justify-center text-[var(--color-text-secondary)]">
          <span className="text-3xl mb-2">📦</span>
          <p className="font-caption text-sm">Sin lotes en el período seleccionado</p>
        </div>
      ) : (
        <div className="w-full h-56 md:h-64" aria-label="Gráfica de estado de lotes por cliente">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="cliente" tick={{ fontSize: 9, fontFamily: "var(--font-caption)" }} />
              <YAxis tick={{ fontSize: 11, fontFamily: "var(--font-caption)" }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: "var(--font-caption)" }} />
              <Bar dataKey="En Espera" stackId="a" fill={ESTADO_COLORS?.["En Espera"]} />
              <Bar dataKey="En Progreso" stackId="a" fill={ESTADO_COLORS?.["En Progreso"]} />
              <Bar dataKey="Terminado" stackId="a" fill={ESTADO_COLORS?.["Terminado"]} />
              <Bar dataKey="Rechazado" stackId="a" fill={ESTADO_COLORS?.["Rechazado"]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}