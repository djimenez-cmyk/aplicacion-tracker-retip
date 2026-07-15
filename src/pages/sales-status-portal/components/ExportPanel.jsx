import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';

export default function ExportPanel({ resultCount, onExport }) {
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState(null);

  const handleExport = async (format) => {
    setExporting(true);
    await new Promise(r => setTimeout(r, 1200));
    setExporting(false);
    const now = new Date();
    setLastExport(`${now?.toLocaleDateString('es-MX')} ${now?.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`);
    if (onExport) onExport(format);
  };

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-sm p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon name="Download" size={18} color="var(--color-primary)" strokeWidth={2} />
          <div>
            <p className="font-caption font-medium text-sm text-[var(--color-text-primary)]">
              Actualizar Resultados
            </p>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">
              {resultCount} documento{resultCount !== 1 ? 's' : ''} encontrado{resultCount !== 1 ? 's' : ''}
              {lastExport && ` · Último export: ${lastExport}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {/*
          <Button
            variant="outline"
            size="sm"
            iconName="FileSpreadsheet"
            iconPosition="left"
            loading={exporting}
            onClick={() => handleExport('excel')}
            disabled={resultCount === 0}
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName="FileText"
            iconPosition="left"
            loading={exporting}
            onClick={() => handleExport('pdf')}
            disabled={resultCount === 0}
          >
            PDF Cliente
          </Button>
          */}
          <Button
            variant="ghost"
            size="sm"
            iconName="RefreshCw"
            iconPosition="left"
            onClick={() => window.location?.reload()}
          >
            Actualizar
          </Button>
        </div>
      </div>
    </div>
  );
}