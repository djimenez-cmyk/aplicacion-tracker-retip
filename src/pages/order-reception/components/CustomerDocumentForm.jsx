import React, { useEffect, useState } from "react";
import Input from "components/ui/Input";
import Icon from "components/AppIcon";
import { supabase } from "../../../lib/supabase";

export default function CustomerDocumentForm({ formData, onChange, errors }) {
  const [clientes, setClientes] = useState([]);
  const [loadingClientes, setLoadingClientes] = useState(true);

  useEffect(() => {
    const fetchClientes = async () => {
      setLoadingClientes(true);
      try {
        const { data, error } = await supabase?.from("cat_clientes")?.select("id, nombre")?.eq("estado", true)?.order("nombre", { ascending: true });
        if (!error && data) {
          setClientes(data);
        }
      } catch (err) {
        console.error("Error cargando clientes:", err);
      } finally {
        setLoadingClientes(false);
      }
    };
    fetchClientes();
  }, []);

  const handleChange = (field, value) => {
    onChange({ ...formData, [field]: value });
  };

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-6">
      <div className="flex items-center gap-2 mb-4 md:mb-6">
        <div className="p-2 bg-[var(--color-primary)] rounded-md">
          <Icon name="FileText" size={18} color="white" strokeWidth={2} />
        </div>
        <div>
          <h2 className="font-heading font-semibold text-base md:text-lg text-[var(--color-text-primary)]">
            Documento Cliente (ODC)
          </h2>
          <p className="font-caption text-xs text-[var(--color-text-secondary)]">
            Complete los datos del documento de orden de cliente
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Input
          label="ID Documento Cliente"
          type="text"
          placeholder="ODC-2026-0001"
          value={formData?.documentId}
          onChange={(e) => handleChange("documentId", e?.target?.value)}
          error={errors?.documentId}
          required
        />

        <div className="flex flex-col gap-1">
          <label className="font-caption text-sm font-medium text-[var(--color-text-primary)]">
            Cliente <span className="text-[var(--color-error)]">*</span>
          </label>
          <select
            value={formData?.customer}
            onChange={(e) => handleChange("customer", e?.target?.value)}
            disabled={loadingClientes}
            className={`w-full px-3 py-2 rounded-md border text-sm font-body bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] transition-all disabled:opacity-60 ${
              errors?.customer
                ? "border-[var(--color-error)]"
                : "border-[var(--color-border)]"
            }`}
            style={{ minHeight: "44px" }}
          >
            <option value="">
              {loadingClientes ? "Cargando clientes..." : "Seleccionar cliente..."}
            </option>
            {clientes?.map((c) => (
              <option key={c?.id} value={c?.id}>
                {c?.nombre}
              </option>
            ))}
          </select>
          {errors?.customer && (
            <p className="font-caption text-xs text-[var(--color-error)]">
              {errors?.customer}
            </p>
          )}
        </div>

        <Input
          label="Fecha de Recepción"
          type="date"
          value={formData?.receptionDate}
          onChange={(e) => handleChange("receptionDate", e?.target?.value)}
          error={errors?.receptionDate}
          required
        />

        <Input
          label="Fecha Compromiso"
          type="date"
          value={formData?.commitmentDate}
          onChange={(e) => handleChange("commitmentDate", e?.target?.value)}
          error={errors?.commitmentDate}
          required
        />

        <div className="md:col-span-2 lg:col-span-1">
          <label className="font-caption text-sm font-medium text-[var(--color-text-primary)] block mb-1">
            Observaciones
          </label>
          <textarea
            value={formData?.observations}
            onChange={(e) => handleChange("observations", e?.target?.value)}
            placeholder="Notas adicionales sobre el pedido..."
            rows={3}
            className="w-full px-3 py-2 rounded-md border border-[var(--color-border)] text-sm font-body bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] resize-none transition-all"
          />
        </div>
      </div>
    </div>
  );
}