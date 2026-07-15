import React from "react";
import Icon from "components/AppIcon";

const SERVICE_LABELS = { afilado: "Afilado", fabricacion: "Fabricación" };
const SERVICE_COLORS = {
  afilado: "bg-blue-100 text-blue-800",
  fabricacion: "bg-purple-100 text-purple-800",
};

export default function GeneratedLotsPreview({ lines, documentId }) {
  const validLines = lines?.filter(
    (l) => l?.partNumber && l?.tool && l?.quantity && l?.serviceType
  );

  if (validLines?.length === 0) return null;

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-[var(--color-secondary)] rounded-md">
          <Icon name="Layers" size={18} color="white" strokeWidth={2} />
        </div>
        <div>
          <h2 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">
            Vista Previa de Lotes a Generar
          </h2>
          <p className="font-caption text-xs text-[var(--color-text-secondary)]">
            Se generarán {validLines?.length} lote{validLines?.length !== 1 ? "s" : ""} automáticamente
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {validLines?.map((line, index) => {
          const lotId = `LT-${documentId || "DRAFT"}-${String(index + 1)?.padStart(3, "0")}`;
          return (
            <div
              key={line?.id || index}
              className="flex flex-wrap items-center gap-3 p-3 bg-[var(--color-muted)] rounded-lg border border-[var(--color-border)]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon name="Package" size={14} color="var(--color-text-secondary)" strokeWidth={2} />
                <span className="font-data text-xs font-medium text-[var(--color-primary)]">
                  {lotId}
                </span>
              </div>
              <div className="flex items-center gap-1 min-w-0">
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">P/N:</span>
                <span className="font-data text-xs text-[var(--color-text-primary)] truncate">{line?.partNumber}</span>
              </div>
              <div className="flex items-center gap-1 min-w-0">
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">Herramienta:</span>
                <span className="font-caption text-xs text-[var(--color-text-primary)] truncate">{line?.tool}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">Cant.:</span>
                <span className="font-data text-xs font-medium text-[var(--color-text-primary)]">{line?.quantity}</span>
              </div>
              <span
                className={`font-caption text-xs px-2 py-0.5 rounded-full font-medium ${
                  SERVICE_COLORS?.[line?.serviceType] || "bg-gray-100 text-gray-700"
                }`}
              >
                {SERVICE_LABELS?.[line?.serviceType] || line?.serviceType}
              </span>
              <div className="ml-auto flex items-center gap-1 text-[var(--color-warning)]">
                <Icon name="Clock" size={12} color="currentColor" strokeWidth={2} />
                <span className="font-caption text-xs">Pendiente</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2">
        <Icon name="Info" size={16} color="#1E3A8A" strokeWidth={2} className="flex-shrink-0 mt-0.5" />
        <p className="font-caption text-xs text-blue-800">
          Los lotes se generarán con estado <strong>En Proceso</strong> y se asignarán rutas de proceso automáticamente según el tipo de servicio seleccionado.
        </p>
      </div>
    </div>
  );
}