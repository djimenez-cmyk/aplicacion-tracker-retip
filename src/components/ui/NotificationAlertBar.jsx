import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';

const PRIORITY_CONFIG = {
  critical: {
    bg: 'bg-error',
    text: 'text-error-foreground',
    border: 'border-error',
    icon: 'AlertOctagon',
    label: 'Crítico',
  },
  warning: {
    bg: 'bg-warning',
    text: 'text-warning-foreground',
    border: 'border-warning',
    icon: 'AlertTriangle',
    label: 'Advertencia',
  },
  info: {
    bg: 'bg-primary',
    text: 'text-primary-foreground',
    border: 'border-primary',
    icon: 'Info',
    label: 'Información',
  },
  success: {
    bg: 'bg-success',
    text: 'text-success-foreground',
    border: 'border-success',
    icon: 'CheckCircle',
    label: 'Completado',
  },
};

const INITIAL_ALERTS = [
  {
    id: 1,
    priority: 'critical',
    message: 'Lote #LT-2024-0891 detenido por falla en control de calidad — Requiere inspección inmediata',
    timestamp: '10:47',
    screen: '/quality-inspection',
    screenLabel: 'Ver Inspección',
  },
  {
    id: 2,
    priority: 'warning',
    message: 'Pedido #PO-5523 con retraso de 2 horas — Producción en línea 3 afectada',
    timestamp: '10:32',
    screen: '/production-dashboard',
    screenLabel: 'Ver Dashboard',
  },
  {
    id: 3,
    priority: 'info',
    message: 'Sincronización de inventario completada — 847 registros actualizados',
    timestamp: '10:15',
    screen: '/lot-management',
    screenLabel: 'Ver Lotes',
  },
];

export default function NotificationAlertBar({ hasNotifications = true }) {
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState([]);

  const visibleAlerts = alerts?.filter((a) => !dismissed?.includes(a?.id));
  const criticalCount = visibleAlerts?.filter((a) => a?.priority === 'critical')?.length;
  const warningCount = visibleAlerts?.filter((a) => a?.priority === 'warning')?.length;

  const handleDismiss = (id) => {
    setDismissed((prev) => [...prev, id]);
  };

  const handleDismissAll = () => {
    setDismissed(alerts?.map((a) => a?.id));
    setExpanded(false);
  };

  if (!hasNotifications || visibleAlerts?.length === 0) return null;

  const topAlert = visibleAlerts?.[0];
  const config = PRIORITY_CONFIG?.[topAlert?.priority];

  return (
    <div
      className="notification-bar"
      role="region"
      aria-label="Alertas de producción"
      aria-live="polite"
    >
      {/* Collapsed / Summary Bar */}
      <div
        className={`flex items-center gap-3 px-4 py-2 ${config?.bg} ${config?.text} cursor-pointer`}
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e?.key === 'Enter' || e?.key === ' ') { e?.preventDefault(); setExpanded(!expanded); } }}
        aria-expanded={expanded}
        style={{ minHeight: '44px' }}
      >
        <Icon name={config?.icon} size={18} color="currentColor" strokeWidth={2} className="flex-shrink-0" />

        {/* Mobile: icon counts only */}
        <div className="flex items-center gap-2 sm:hidden">
          {criticalCount > 0 && (
            <span className="font-caption font-medium text-sm">{criticalCount} crítico{criticalCount > 1 ? 's' : ''}</span>
          )}
          {warningCount > 0 && (
            <span className="font-caption font-medium text-sm">{warningCount} advertencia{warningCount > 1 ? 's' : ''}</span>
          )}
        </div>

        {/* Desktop: full message */}
        <p className="hidden sm:block font-caption text-sm font-medium truncate flex-1">
          {topAlert?.message}
        </p>

        {visibleAlerts?.length > 1 && (
          <span className="hidden sm:flex items-center gap-1 font-caption text-xs opacity-90 flex-shrink-0">
            <span>+{visibleAlerts?.length - 1} más</span>
          </span>
        )}

        <div className="flex items-center gap-2 ml-auto flex-shrink-0">
          <span className="font-caption text-xs opacity-80">{topAlert?.timestamp}</span>
          <Icon
            name={expanded ? 'ChevronUp' : 'ChevronDown'}
            size={16}
            color="currentColor"
            strokeWidth={2}
          />
        </div>
      </div>
      {/* Expanded Alert List */}
      {expanded && (
        <div className="bg-card border-t border-border">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <span className="font-caption font-medium text-sm text-foreground">
              {visibleAlerts?.length} alerta{visibleAlerts?.length > 1 ? 's' : ''} activa{visibleAlerts?.length > 1 ? 's' : ''}
            </span>
            <button
              onClick={handleDismissAll}
              className="font-caption text-xs text-text-secondary hover:text-foreground transition-colors duration-[250ms] px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{ minHeight: '32px' }}
            >
              Descartar todas
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {visibleAlerts?.map((alert) => {
              const alertConfig = PRIORITY_CONFIG?.[alert?.priority];
              return (
                <div
                  key={alert?.id}
                  className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-b-0 hover:bg-muted transition-colors duration-[250ms]"
                >
                  <div className={`flex-shrink-0 mt-0.5 p-1 rounded ${alertConfig?.bg}`}>
                    <Icon name={alertConfig?.icon} size={14} color="white" strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`font-caption text-xs font-medium px-1.5 py-0.5 rounded ${alertConfig?.bg} ${alertConfig?.text}`}>
                        {alertConfig?.label}
                      </span>
                      <span className="font-caption text-xs text-text-secondary">{alert?.timestamp}</span>
                    </div>
                    <p className="font-caption text-sm text-foreground leading-snug">{alert?.message}</p>
                    {alert?.screen && (
                      <a
                        href={alert?.screen}
                        className="inline-flex items-center gap-1 font-caption text-xs text-primary hover:underline mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        onClick={(e) => { e?.stopPropagation(); setExpanded(false); }}
                      >
                        {alert?.screenLabel}
                        <Icon name="ArrowRight" size={12} color="currentColor" strokeWidth={2} />
                      </a>
                    )}
                  </div>
                  <button
                    onClick={(e) => { e?.stopPropagation(); handleDismiss(alert?.id); }}
                    className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Descartar alerta: ${alert?.message?.substring(0, 30)}...`}
                  >
                    <Icon name="X" size={14} color="currentColor" strokeWidth={2} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}