import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from 'components/AppIcon';

const STATUS_COLORS = {
  active: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  idle: 'bg-muted-foreground',
};

const INITIAL_STATUS = {
  system: 'active',
  lastUpdated: '00:52',
  metrics: [
    {
      id: 'active-lots',
      label: 'Lotes Activos',
      value: 24,
      icon: 'Layers',
      status: 'active',
      path: '/lot-management',
      trend: '+3',
      trendUp: true,
    },
    {
      id: 'pending-orders',
      label: 'Pedidos Pendientes',
      value: 7,
      icon: 'ClipboardList',
      status: 'warning',
      path: '/order-reception',
      trend: '-2',
      trendUp: false,
    },
    {
      id: 'quality-holds',
      label: 'En Inspección',
      value: 3,
      icon: 'ShieldCheck',
      status: 'error',
      path: '/quality-inspection',
      trend: '+1',
      trendUp: false,
    },
    {
      id: 'operators',
      label: 'Operadores Activos',
      value: 12,
      icon: 'Users',
      status: 'active',
      path: '/operator-mobile-interface',
      trend: '0',
      trendUp: null,
    },
  ],
};

export default function StatusIndicatorPanel({ compact = false }) {
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [expanded, setExpanded] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now?.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const systemStatusConfig = {
    active: { color: 'text-success', bg: 'bg-success', label: 'Operativo', icon: 'CheckCircle2' },
    warning: { color: 'text-warning', bg: 'bg-warning', label: 'Advertencia', icon: 'AlertTriangle' },
    error: { color: 'text-error', bg: 'bg-error', label: 'Error', icon: 'AlertOctagon' },
  };

  const sysConfig = systemStatusConfig?.[status?.system] || systemStatusConfig?.active;

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 bg-card border border-border rounded-md shadow-sm">
        <div className={`w-2 h-2 rounded-full ${sysConfig?.bg} flex-shrink-0`} aria-hidden="true" />
        <span className="font-caption text-xs text-text-secondary">{sysConfig?.label}</span>
        <div className="flex items-center gap-2 ml-2">
          {status?.metrics?.slice(0, 2)?.map((metric) => (
            <div key={metric?.id} className="flex items-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${STATUS_COLORS?.[metric?.status]}`} aria-hidden="true" />
              <span className="font-data text-xs text-foreground font-medium">{metric?.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Toggle Button */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-md border transition-all duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1
          ${expanded ? 'bg-card border-primary shadow-md' : 'bg-card border-border hover:border-primary/50 hover:shadow-sm'}
        `}
        aria-expanded={expanded}
        aria-label="Panel de estado del sistema"
        style={{ minHeight: '44px' }}
      >
        <div className={`w-2 h-2 rounded-full ${sysConfig?.bg} flex-shrink-0`} aria-hidden="true" />
        <span className={`font-caption text-xs font-medium ${sysConfig?.color} hidden sm:block`}>
          {sysConfig?.label}
        </span>
        <div className="flex items-center gap-1.5 ml-1">
          {status?.metrics?.map((metric) => (
            <div
              key={metric?.id}
              className="flex items-center gap-1"
              title={`${metric?.label}: ${metric?.value}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${STATUS_COLORS?.[metric?.status]}`} aria-hidden="true" />
              <span className="font-data text-xs text-foreground font-medium">{metric?.value}</span>
            </div>
          ))}
        </div>
        <Icon
          name={expanded ? 'ChevronUp' : 'ChevronDown'}
          size={14}
          color="currentColor"
          strokeWidth={2}
          className="text-text-secondary ml-1"
        />
      </button>
      {/* Expanded Panel */}
      {expanded && (
        <>
          <div
            className="fixed inset-0 z-[99]"
            onClick={() => setExpanded(false)}
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-full mt-2 w-72 bg-card border border-border rounded-md shadow-lg z-dropdown overflow-hidden"
            role="region"
            aria-label="Estado del sistema de producción"
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted">
              <div className="flex items-center gap-2">
                <Icon name={sysConfig?.icon} size={16} color="currentColor" strokeWidth={2} className={sysConfig?.color} />
                <span className="font-caption font-medium text-sm text-foreground">Estado del Sistema</span>
              </div>
              <div className="flex items-center gap-1.5 text-text-secondary">
                <Icon name="Clock" size={12} color="currentColor" strokeWidth={2} />
                <span className="font-data text-xs">{currentTime}</span>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="p-3 grid grid-cols-2 gap-2">
              {status?.metrics?.map((metric) => (
                <Link
                  key={metric?.id}
                  to={metric?.path}
                  onClick={() => setExpanded(false)}
                  className="flex flex-col gap-1.5 p-3 rounded-md border border-border hover:border-primary/50 hover:bg-muted transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group"
                  style={{ minHeight: '80px' }}
                >
                  <div className="flex items-center justify-between">
                    <div className={`p-1 rounded ${STATUS_COLORS?.[metric?.status]} bg-opacity-10`}>
                      <Icon name={metric?.icon} size={14} color="currentColor" strokeWidth={2} className={
                        metric?.status === 'active' ? 'text-success' :
                        metric?.status === 'warning' ? 'text-warning' :
                        metric?.status === 'error' ? 'text-error' : 'text-muted-foreground'
                      } />
                    </div>
                    <div className={`flex items-center gap-0.5 font-caption text-xs ${
                      metric?.trendUp === true ? 'text-success' :
                      metric?.trendUp === false ? 'text-error' : 'text-text-secondary'
                    }`}>
                      {metric?.trendUp === true && <Icon name="TrendingUp" size={10} color="currentColor" strokeWidth={2} />}
                      {metric?.trendUp === false && <Icon name="TrendingDown" size={10} color="currentColor" strokeWidth={2} />}
                      <span>{metric?.trend}</span>
                    </div>
                  </div>
                  <div>
                    <div className="font-data text-xl font-medium text-foreground leading-none">{metric?.value}</div>
                    <div className="font-caption text-xs text-text-secondary mt-0.5 leading-tight">{metric?.label}</div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-border bg-muted flex items-center justify-between">
              <span className="font-caption text-xs text-text-secondary">
                Actualizado: {status?.lastUpdated}
              </span>
              <Link
                to="/production-dashboard"
                onClick={() => setExpanded(false)}
                className="flex items-center gap-1 font-caption text-xs text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                Ver Dashboard
                <Icon name="ArrowRight" size={12} color="currentColor" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}