import React from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import Input from 'components/ui/Input';

export default function InspectionForm({ formData, onChange, onSubmit, lotQuantity, submitting }) {
  const totalEntered = (parseInt(formData?.piezas_buenas) || 0) + (parseInt(formData?.piezas_scrap) || 0);
  const quantityMismatch = totalEntered > 0 && totalEntered !== lotQuantity;
  const quantityMatch = totalEntered === lotQuantity;

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <h3 className="font-heading font-semibold text-base md:text-lg text-[var(--color-text-primary)] mb-4">
        Registro de Inspección
      </h3>
      {/* Decision Buttons */}
      <div className="mb-6">
        <p className="font-caption text-sm font-medium text-[var(--color-text-secondary)] mb-3">
          Resultado de Inspección <span className="text-[var(--color-error)]">*</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChange('resultado', 'aprobado')}
            className={`flex items-center gap-3 p-4 rounded-[var(--radius-md)] border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] ${
              formData?.resultado === 'aprobado'
                ? 'border-[var(--color-success)] bg-green-50 text-green-700' :'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:border-green-300'
            }`}
            style={{ minHeight: '64px' }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${formData?.resultado === 'aprobado' ? 'bg-green-100' : 'bg-[var(--color-muted)]'}`}>
              <Icon name="CheckCircle2" size={22} color={formData?.resultado === 'aprobado' ? 'var(--color-success)' : 'currentColor'} strokeWidth={2} />
            </div>
            <div className="text-left">
              <p className="font-heading font-semibold text-sm">APROBADO</p>
              <p className="font-caption text-xs opacity-70">Lote pasa a siguiente proceso</p>
            </div>
            {formData?.resultado === 'aprobado' && (
              <Icon name="Check" size={18} color="var(--color-success)" strokeWidth={2.5} className="ml-auto" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChange('resultado', 'scrap')}
            className={`flex items-center gap-3 p-4 rounded-[var(--radius-md)] border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] ${
              formData?.resultado === 'scrap' ?'border-[var(--color-error)] bg-red-50 text-red-700' :'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:border-red-300'
            }`}
            style={{ minHeight: '64px' }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${formData?.resultado === 'scrap' ? 'bg-red-100' : 'bg-[var(--color-muted)]'}`}>
              <Icon name="XCircle" size={22} color={formData?.resultado === 'scrap' ? 'var(--color-error)' : 'currentColor'} strokeWidth={2} />
            </div>
            <div className="text-left">
              <p className="font-heading font-semibold text-sm">SCRAP</p>
              <p className="font-caption text-xs opacity-70">Lote va a revisión de rechazo</p>
            </div>
            {formData?.resultado === 'scrap' && (
              <Icon name="Check" size={18} color="var(--color-error)" strokeWidth={2.5} className="ml-auto" />
            )}
          </button>
        </div>
      </div>
      {/* Quantity Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <Input
            label="Piezas Buenas"
            type="number"
            placeholder="0"
            value={formData?.piezas_buenas}
            onChange={(e) => onChange('piezas_buenas', e?.target?.value)}
            min={0}
            max={lotQuantity}
            required
          />
        </div>
        <div>
          <Input
            label="Piezas Scrap"
            type="number"
            placeholder="0"
            value={formData?.piezas_scrap}
            onChange={(e) => onChange('piezas_scrap', e?.target?.value)}
            min={0}
            max={lotQuantity}
            required
          />
        </div>
      </div>
      {/* Quantity Validation */}
      {totalEntered > 0 && (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-md mb-4 font-caption text-sm ${
          quantityMatch ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          <Icon name={quantityMatch ? 'CheckCircle2' : 'AlertCircle'} size={15} color="currentColor" strokeWidth={2} />
          <span>
            Total ingresado: <strong>{totalEntered}</strong> / Cantidad del lote: <strong>{lotQuantity}</strong>
            {quantityMismatch && ' — Los totales no coinciden'}
          </span>
        </div>
      )}
      {/* Comments */}
      <div className="mb-6">
        <label className="block font-caption text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
          Comentarios / Observaciones
        </label>
        <textarea
          value={formData?.comentarios}
          onChange={(e) => onChange('comentarios', e?.target?.value)}
          placeholder="Describa los hallazgos de la inspección, defectos encontrados, condiciones del lote..."
          maxLength={500}
          rows={4}
          className="w-full px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-sm)] bg-[var(--color-background)] text-[var(--color-text-primary)] font-body text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] focus:border-transparent placeholder:text-[var(--color-text-secondary)]"
        />
        <p className="font-caption text-xs text-[var(--color-text-secondary)] text-right mt-1">
          {formData?.comentarios?.length}/500 caracteres
        </p>
      </div>
      <Button
        variant="default"
        size="lg"
        fullWidth
        loading={submitting}
        iconName="ClipboardCheck"
        iconPosition="left"
        onClick={onSubmit}
        disabled={!formData?.resultado || quantityMismatch || submitting}
      >
        Registrar Inspección
      </Button>
    </div>
  );
}