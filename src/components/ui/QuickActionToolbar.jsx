import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from 'components/AppIcon';

const SCREEN_ACTIONS = {
  '/operator-mobile-interface': [
    {
      id: 'scan-barcode',
      label: 'Escanear Código',
      icon: 'ScanLine',
      variant: 'primary',
      shortcut: 'F1',
      confirmRequired: false,
    },
    {
      id: 'update-status',
      label: 'Actualizar Estado',
      icon: 'RefreshCw',
      variant: 'secondary',
      shortcut: 'F2',
      confirmRequired: false,
    },
    {
      id: 'report-issue',
      label: 'Reportar Problema',
      icon: 'AlertTriangle',
      variant: 'warning',
      shortcut: 'F3',
      confirmRequired: true,
      confirmMessage: '¿Desea reportar un problema en esta operación?',
    },
    {
      id: 'complete-lot',
      label: 'Completar Lote',
      icon: 'CheckCircle',
      variant: 'success',
      shortcut: 'F4',
      confirmRequired: true,
      confirmMessage: '¿Confirma que el lote está completo y listo para inspección?',
    },
  ],
  '/quality-inspection': [
    {
      id: 'scan-sample',
      label: 'Escanear Muestra',
      icon: 'ScanLine',
      variant: 'primary',
      shortcut: 'F1',
      confirmRequired: false,
    },
    {
      id: 'approve-lot',
      label: 'Aprobar Lote',
      icon: 'ShieldCheck',
      variant: 'success',
      shortcut: 'F2',
      confirmRequired: true,
      confirmMessage: '¿Confirma la aprobación de este lote? Esta acción no se puede deshacer.',
    },
    {
      id: 'reject-lot',
      label: 'Rechazar Lote',
      icon: 'ShieldX',
      variant: 'danger',
      shortcut: 'F3',
      confirmRequired: true,
      confirmMessage: '¿Confirma el rechazo de este lote? Se generará un reporte de no conformidad.',
    },
    {
      id: 'hold-lot',
      label: 'Poner en Espera',
      icon: 'PauseCircle',
      variant: 'warning',
      shortcut: 'F4',
      confirmRequired: true,
      confirmMessage: '¿Desea poner este lote en espera para revisión adicional?',
    },
  ],
  '/lot-management': [
    {
      id: 'new-lot',
      label: 'Nuevo Lote',
      icon: 'Plus',
      variant: 'primary',
      shortcut: 'F1',
      confirmRequired: false,
    },
    {
      id: 'scan-lot',
      label: 'Escanear Lote',
      icon: 'ScanLine',
      variant: 'secondary',
      shortcut: 'F2',
      confirmRequired: false,
    },
    {
      id: 'export-report',
      label: 'Exportar Reporte',
      icon: 'Download',
      variant: 'secondary',
      shortcut: 'F3',
      confirmRequired: false,
    },
  ],
  '/order-reception': [
    {
      id: 'new-order',
      label: 'Nuevo Pedido',
      icon: 'FilePlus',
      variant: 'primary',
      shortcut: 'F1',
      confirmRequired: false,
    },
    /*
    {
      id: 'scan-order',
      label: 'Escanear Pedido',
      icon: 'ScanLine',
      variant: 'secondary',
      shortcut: 'F2',
      confirmRequired: false,
    },*/
    {
      id: 'generate-lots',
      label: 'Generar Lotes',
      icon: 'Layers',
      variant: 'success',
      shortcut: 'F3',
      confirmRequired: true,
      confirmMessage: '¿Desea generar los lotes de producción para este pedido?',
    },
  ],
};

const VARIANT_STYLES = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm',
  secondary: 'bg-card text-foreground border border-border hover:bg-muted shadow-sm',
  success: 'bg-success text-success-foreground hover:bg-success/90 shadow-sm',
  warning: 'bg-warning text-warning-foreground hover:bg-warning/90 shadow-sm',
  danger: 'bg-error text-error-foreground hover:bg-error/90 shadow-sm',
};

export default function QuickActionToolbar({ onAction }) {
  const location = useLocation();
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [loadingAction, setLoadingAction] = useState(null);

  const actions = SCREEN_ACTIONS?.[location?.pathname] || [];

  if (actions?.length === 0) return null;

  const handleActionClick = (action) => {
    if (action?.confirmRequired) {
      setConfirmDialog(action);
    } else {
      executeAction(action);
    }
  };

  const executeAction = async (action) => {
    setLoadingAction(action?.id);
    setConfirmDialog(null);
    try {
      // Simulate async operation
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (onAction) onAction(action?.id, action?.label);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleConfirm = () => {
    if (confirmDialog) {
      executeAction(confirmDialog);
    }
  };

  const handleCancelConfirm = () => {
    setConfirmDialog(null);
  };

  return (
    <>
      <div
        className="quick-action-toolbar flex-wrap gap-2"
        role="toolbar"
        aria-label="Acciones rápidas"
      >
        <div className="flex items-center gap-1 mr-2">
          <Icon name="Zap" size={14} color="currentColor" strokeWidth={2} className="text-accent" />
          <span className="font-caption text-xs text-text-secondary font-medium hidden sm:block">
            Acciones Rápidas
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {actions?.map((action) => (
            <button
              key={action?.id}
              onClick={() => handleActionClick(action)}
              disabled={loadingAction !== null}
              className={`
                flex items-center gap-2 px-4 rounded-md font-caption text-sm font-medium
                transition-all duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1
                disabled:opacity-50 disabled:cursor-not-allowed
                active:scale-[0.96]
                ${VARIANT_STYLES?.[action?.variant]}
              `}
              style={{ minHeight: '48px', minWidth: '48px' }}
              aria-label={`${action?.label} (${action?.shortcut})`}
              title={`${action?.label} — ${action?.shortcut}`}
            >
              {loadingAction === action?.id ? (
                <Icon name="Loader2" size={16} color="currentColor" strokeWidth={2} className="animate-spin" />
              ) : (
                <Icon name={action?.icon} size={16} color="currentColor" strokeWidth={2} />
              )}
              <span className="hidden sm:block">{action?.label}</span>
              <span className="hidden lg:flex items-center justify-center w-5 h-5 rounded text-xs opacity-60 bg-black/10 font-data">
                {action?.shortcut}
              </span>
            </button>
          ))}
        </div>
      </div>
      {/* Confirmation Dialog */}
      {confirmDialog && (
        <>
          <div
            className="fixed inset-0 bg-foreground/60 z-modal flex items-center justify-center p-4"
            onClick={handleCancelConfirm}
            role="presentation"
          >
            <div
              className="bg-card rounded-lg shadow-xl border border-border w-full max-w-md p-6"
              onClick={(e) => e?.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-dialog-title"
              aria-describedby="confirm-dialog-message"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className={`p-2 rounded-md flex-shrink-0 ${
                  confirmDialog?.variant === 'danger' ? 'bg-error/10' :
                  confirmDialog?.variant === 'warning' ? 'bg-warning/10' : 'bg-primary/10'
                }`}>
                  <Icon
                    name={confirmDialog?.icon}
                    size={20}
                    color="currentColor"
                    strokeWidth={2}
                    className={
                      confirmDialog?.variant === 'danger' ? 'text-error' :
                      confirmDialog?.variant === 'warning' ? 'text-warning' : 'text-primary'
                    }
                  />
                </div>
                <div>
                  <h3 id="confirm-dialog-title" className="font-heading font-semibold text-base text-foreground mb-1">
                    Confirmar: {confirmDialog?.label}
                  </h3>
                  <p id="confirm-dialog-message" className="font-body text-sm text-text-secondary leading-relaxed">
                    {confirmDialog?.confirmMessage}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 justify-end mt-6">
                <button
                  onClick={handleCancelConfirm}
                  className="flex items-center gap-2 px-4 rounded-md font-caption text-sm font-medium bg-card text-foreground border border-border hover:bg-muted transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ minHeight: '48px' }}
                >
                  <Icon name="X" size={16} color="currentColor" strokeWidth={2} />
                  Cancelar
                </button>
                <button
                  onClick={handleConfirm}
                  className={`
                    flex items-center gap-2 px-4 rounded-md font-caption text-sm font-medium
                    transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                    active:scale-[0.96]
                    ${VARIANT_STYLES?.[confirmDialog?.variant]}
                  `}
                  style={{ minHeight: '48px' }}
                  autoFocus
                >
                  <Icon name="Check" size={16} color="currentColor" strokeWidth={2} />
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}