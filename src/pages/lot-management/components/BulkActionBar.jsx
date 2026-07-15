import React from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';

export default function BulkActionBar({ selectedCount, onClear, onBulkAction }) {
  if (selectedCount === 0) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[var(--z-modal)] bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-full bg-[var(--color-primary)] flex items-center justify-center">
          <span className="text-xs font-bold text-white">{selectedCount}</span>
        </div>
        <span className="text-sm font-caption text-[var(--color-foreground)]">lote{selectedCount > 1 ? 's' : ''} seleccionado{selectedCount > 1 ? 's' : ''}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="destructive" size="sm" iconName="Trash2" iconPosition="left" iconSize={14} onClick={() => onBulkAction('delete')}>
          Eliminar
        </Button>
        <button
          onClick={onClear}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[var(--color-muted)] transition-colors"
          aria-label="Cancelar selección"
        >
          <Icon name="X" size={16} color="var(--color-muted-foreground)" />
        </button>
      </div>
    </div>
  );
}