import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';

const INSPECTORS = [
  { id: 1, nombre: 'Carlos Mendoza', codigo: 'INS-001' },
  { id: 2, nombre: 'Ana Gutiérrez', codigo: 'INS-002' },
  { id: 3, nombre: 'Roberto Sánchez', codigo: 'INS-003' },
];

export default function DigitalSignature({ onSign, signed, signedBy, signedAt }) {
  const [selectedInspector, setSelectedInspector] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSign = () => {
    if (!selectedInspector) {
      setError('Seleccione un inspector');
      return;
    }
    if (pin !== '1234') {
      setError('PIN incorrecto. Use: 1234');
      return;
    }
    const inspector = INSPECTORS?.find((i) => i?.id === parseInt(selectedInspector));
    setError('');
    onSign(inspector);
  };

  if (signed) {
    return (
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Icon name="BadgeCheck" size={22} color="var(--color-success)" strokeWidth={2} />
          </div>
          <div>
            <p className="font-heading font-semibold text-sm text-[var(--color-text-primary)]">Firma Digital Registrada</p>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">{signedBy} · {signedAt}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
        <Icon name="PenLine" size={18} color="currentColor" strokeWidth={2} />
        Firma Digital del Inspector
      </h3>
      <div className="space-y-3">
        <div>
          <label className="block font-caption text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
            Inspector <span className="text-[var(--color-error)]">*</span>
          </label>
          <select
            value={selectedInspector}
            onChange={(e) => setSelectedInspector(e?.target?.value)}
            className="w-full px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-sm)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-caption text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
            style={{ minHeight: '44px' }}
          >
            <option value="">Seleccionar inspector...</option>
            {INSPECTORS?.map((i) => (
              <option key={i?.id} value={i?.id}>{i?.nombre} ({i?.codigo})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-caption text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
            PIN de Confirmación <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e?.target?.value)}
            placeholder="••••"
            maxLength={4}
            className="w-full px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-sm)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-data text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] tracking-widest"
            style={{ minHeight: '44px' }}
          />
          <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-1">PIN de demostración: 1234</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-[var(--color-error)] font-caption text-sm">
            <Icon name="AlertCircle" size={14} color="currentColor" strokeWidth={2} />
            <span>{error}</span>
          </div>
        )}

        <Button
          variant="secondary"
          iconName="PenLine"
          iconPosition="left"
          fullWidth
          onClick={handleSign}
        >
          Firmar Inspección
        </Button>
      </div>
    </div>
  );
}