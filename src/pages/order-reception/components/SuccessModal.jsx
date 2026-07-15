import React from "react";
import { useNavigate } from "react-router-dom";
import Button from "components/ui/Button";
import Icon from "components/AppIcon";

export default function SuccessModal({ isOpen, documentId, lotsCount, onClose, onNewOrder }) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[300] flex items-center justify-center p-4">
      <div
        className="bg-[var(--color-card)] rounded-xl shadow-xl border border-[var(--color-border)] w-full max-w-md p-6 md:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-modal-title"
      >
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Icon name="CheckCircle2" size={36} color="var(--color-success)" strokeWidth={2} />
          </div>
          <h3
            id="success-modal-title"
            className="font-heading font-bold text-xl text-[var(--color-text-primary)] mb-2"
          >
            ¡Pedido Completado!
          </h3>
          <p className="font-body text-sm text-[var(--color-text-secondary)]">
            El documento <strong className="font-data text-[var(--color-primary)]">{documentId}</strong> ha sido
            registrado exitosamente.
          </p>
        </div>

        <div className="bg-[var(--color-muted)] rounded-lg p-4 mb-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-caption text-sm text-[var(--color-text-secondary)]">Documento:</span>
            <span className="font-data text-sm font-medium text-[var(--color-text-primary)]">{documentId}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-caption text-sm text-[var(--color-text-secondary)]">Lotes generados:</span>
            <span className="font-data text-sm font-medium text-[var(--color-success)]">{lotsCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-caption text-sm text-[var(--color-text-secondary)]">Estado:</span>
            <span className="font-caption text-xs px-2 py-0.5 bg-green-100 text-green-800 rounded-full font-medium">
              En Espera
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            size="default"
            fullWidth
            iconName="Plus"
            iconPosition="left"
            onClick={onNewOrder}
          >
            Nuevo Pedido
          </Button>
          <Button
            variant="default"
            size="default"
            fullWidth
            iconName="Layers"
            iconPosition="left"
            onClick={() => navigate("/lot-management")}
          >
            Ver Lotes
          </Button>
        </div>
      </div>
    </div>
  );
}