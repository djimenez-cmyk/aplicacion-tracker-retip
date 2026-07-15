import React from "react";
import Button from "components/ui/Button";
import Icon from "components/AppIcon";

export default function ActionBar({
  onSaveDraft,
  onCompleteOrder,
  isSaving,
  isCompleting,
  isDraft,
  hasValidLines,
}) {
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
          <Icon name="Info" size={16} color="currentColor" strokeWidth={2} />
          <p className="font-caption text-xs">
            {isDraft
              ? "Borrador guardado — Complete el formulario para completar el pedido"
              : "Complete todos los campos requeridos antes de proceder"}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          {/*
          <Button
            variant="outline"
            size="default"
            iconName="Save"
            iconPosition="left"
            loading={isSaving}
            onClick={onSaveDraft}
          >
            Guardar Borrador
          </Button>
          */}
          <Button
            variant="default"
            size="default"
            iconName="CheckCircle"
            iconPosition="left"
            loading={isCompleting}
            disabled={!hasValidLines}
            onClick={onCompleteOrder}
          >
            Completar Pedido
          </Button>
        </div>
      </div>
    </div>
  );
}