import React from 'react';
import Icon from 'components/AppIcon';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const LOG_TYPE_CONFIG = {
  start: { icon: 'Play', color: 'text-green-600', bg: 'bg-green-100', label: 'Inicio' },
  complete: { icon: 'CheckCircle', color: 'text-blue-600', bg: 'bg-blue-100', label: 'Completado' },
  scrap: { icon: 'AlertTriangle', color: 'text-red-600', bg: 'bg-red-100', label: 'Scrap' },
};

export default function OperationLog({ logs }) {
  if (!logs || logs?.length === 0) {
    return (
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 text-center">
        <Icon name="ClipboardList" size={32} color="var(--color-muted-foreground)" strokeWidth={1.5} className="mx-auto mb-2" />
        <p className="font-caption text-sm text-[var(--color-text-secondary)]">Sin operaciones registradas en esta sesión</p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
      <div className="px-4 py-3 md:px-5 md:py-4 border-b border-[var(--color-border)] flex items-center gap-2">
        <Icon name="ClipboardList" size={18} color="var(--color-primary)" strokeWidth={2} />
        <h3 className="font-heading font-semibold text-sm md:text-base text-[var(--color-text-primary)]">
          Registro de Operaciones
        </h3>
        <span className="ml-auto font-data text-xs bg-[var(--color-muted)] text-[var(--color-text-secondary)] px-2 py-0.5 rounded-full">
          {logs?.length}
        </span>
      </div>
      <div className="divide-y divide-[var(--color-border)] max-h-64 overflow-y-auto">
        {[...logs]?.reverse()?.map((log) => {
          const config = LOG_TYPE_CONFIG?.[log?.type] || LOG_TYPE_CONFIG?.start;
          return (
            <div key={log?.id} className="px-4 py-3 md:px-5 flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full ${config?.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                <Icon name={config?.icon} size={14} color="currentColor" strokeWidth={2.5} className={config?.color} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className={`font-caption text-xs font-medium ${config?.color}`}>{config?.label}</span>
                  <span className="font-data text-xs text-[var(--color-text-secondary)] flex-shrink-0">
                    {format(new Date(log.timestamp), 'HH:mm:ss', { locale: es })}
                  </span>
                </div>
                <p className="font-data text-xs text-[var(--color-text-primary)] truncate">{log?.lotId}</p>
                {log?.details && (
                  <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5 line-clamp-2">{log?.details}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}