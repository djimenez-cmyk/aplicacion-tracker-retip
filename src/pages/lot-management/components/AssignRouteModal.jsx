import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';

const AVAILABLE_STEPS = [
  { id: 'afilado', label: 'Afilado', icon: 'Scissors', estimatedTime: '2h' },
  { id: 'inspeccion', label: 'Inspección', icon: 'Eye', estimatedTime: '30min' },
  { id: 'recubrimiento', label: 'Recubrimiento', icon: 'Layers', estimatedTime: '4h' },
  { id: 'inspeccion_final', label: 'Inspección Final', icon: 'ShieldCheck', estimatedTime: '45min' },
  { id: 'maquila', label: 'Maquila Externa', icon: 'Factory', estimatedTime: '24h' },
];

export default function AssignRouteModal({ selectedCount, onClose, onAssign }) {
  const [selectedSteps, setSelectedSteps] = useState(['afilado', 'inspeccion', 'inspeccion_final']);

  const toggleStep = (id) => {
    setSelectedSteps(prev => prev?.includes(id) ? prev?.filter(s => s !== id) : [...prev, id]);
  };

  const orderedSteps = AVAILABLE_STEPS?.filter(s => selectedSteps?.includes(s?.id));

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-[var(--color-card)] rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <div>
            <h2 className="font-heading font-semibold text-base text-[var(--color-foreground)]">Asignar Ruta de Proceso</h2>
            <p className="text-xs text-[var(--color-muted-foreground)]">{selectedCount} lote{selectedCount > 1 ? 's' : ''} seleccionado{selectedCount > 1 ? 's' : ''}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[var(--color-muted)] transition-colors">
            <Icon name="X" size={18} color="var(--color-muted-foreground)" />
          </button>
        </div>
        <div className="p-5 flex flex-col gap-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">Seleccione los pasos de proceso en el orden deseado:</p>
          <div className="flex flex-col gap-2">
            {AVAILABLE_STEPS?.map(step => (
              <label key={step?.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${selectedSteps?.includes(step?.id) ? 'border-[var(--color-primary)] bg-blue-50' : 'border-[var(--color-border)] hover:bg-[var(--color-muted)]'}`}>
                <input
                  type="checkbox"
                  checked={selectedSteps?.includes(step?.id)}
                  onChange={() => toggleStep(step?.id)}
                  className="w-4 h-4 rounded accent-[var(--color-primary)]"
                />
                <Icon name={step?.icon} size={16} color={selectedSteps?.includes(step?.id) ? 'var(--color-primary)' : 'var(--color-muted-foreground)'} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[var(--color-foreground)]">{step?.label}</p>
                  <p className="text-xs text-[var(--color-muted-foreground)]">Tiempo estimado: {step?.estimatedTime}</p>
                </div>
                {selectedSteps?.includes(step?.id) && (
                  <span className="text-xs font-data font-bold text-[var(--color-primary)]">
                    {selectedSteps?.indexOf(step?.id) + 1}
                  </span>
                )}
              </label>
            ))}
          </div>
          {orderedSteps?.length > 0 && (
            <div className="bg-[var(--color-muted)] rounded-lg p-3">
              <p className="text-xs font-caption text-[var(--color-muted-foreground)] mb-2">Ruta resultante:</p>
              <p className="text-sm text-[var(--color-foreground)]">{orderedSteps?.map(s => s?.label)?.join(' → ')}</p>
            </div>
          )}
        </div>
        <div className="border-t border-[var(--color-border)] px-5 py-4 flex justify-end gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button>
          <Button variant="default" size="sm" disabled={selectedSteps?.length === 0} onClick={() => { onAssign(orderedSteps); onClose(); }}>
            Asignar Ruta
          </Button>
        </div>
      </div>
    </div>
  );
}