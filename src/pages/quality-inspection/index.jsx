import React, { useState } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import NotificationAlertBar from 'components/ui/NotificationAlertBar';
import QuickActionToolbar from 'components/ui/QuickActionToolbar';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import LotInfoCard from './components/LotInfoCard';
import InspectionForm from './components/InspectionForm';
import PhotoEvidence from './components/PhotoEvidence';
import InspectionHistory from './components/InspectionHistory';
import LotSelector from './components/LotSelector';
import DigitalSignature from './components/DigitalSignature';
import BatchInspectionMode from './components/BatchInspectionMode';

const PROCESS_HISTORY = [
  { nombre: 'Recepción', completado: true },
  { nombre: 'Afilado', completado: true },
  { nombre: 'Inspección', completado: false },
  { nombre: 'Recubrimiento', completado: false },
  { nombre: 'Inspección Final', completado: false },
];

const INITIAL_FORM = {
  resultado: '',
  piezas_buenas: '',
  piezas_scrap: '',
  comentarios: '',
};

export default function QualityInspection() {
  const [selectedLot, setSelectedLot] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [signed, setSigned] = useState(false);
  const [signedBy, setSignedBy] = useState('');
  const [signedAt, setSignedAt] = useState('');
  const [activeTab, setActiveTab] = useState('form');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleLotSelect = (lot) => {
    setSelectedLot(lot);
    setFormData(INITIAL_FORM);
    setSubmitted(false);
    setSigned(false);
    setShowSuccess(false);
  };

  const handleSubmit = async () => {
    if (!formData?.resultado) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSubmitting(false);
    setSubmitted(true);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 4000);
  };

  const handleSign = (inspector) => {
    setSigned(true);
    setSignedBy(inspector?.nombre);
    setSignedAt(new Date()?.toLocaleString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
  };

  const handleNewInspection = () => {
    setSelectedLot(null);
    setFormData(INITIAL_FORM);
    setSubmitted(false);
    setSigned(false);
    setShowSuccess(false);
  };

  const tabs = [
    { id: 'form', label: 'Inspección', icon: 'ClipboardCheck' },
    { id: 'batch', label: 'Por Lote', icon: 'Layers' },
    { id: 'history', label: 'Historial', icon: 'History' },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      {/*<NotificationAlertBar hasNotifications={true} />*/}
      {/* Page offset for fixed nav + notification bar */}
      <div className="pt-[60px]">
        <QuickActionToolbar />

        <main className="px-4 md:px-6 lg:px-8 py-4 md:py-6 max-w-screen-xl mx-auto">

          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="font-heading font-bold text-xl md:text-2xl lg:text-3xl text-[var(--color-text-primary)]">
                Módulo de Inspección
              </h1>
              <p className="font-caption text-sm text-[var(--color-text-secondary)] mt-0.5">
                Registro y validación de calidad por lote de producción
              </p>
            </div>
            <div className="flex items-center gap-2">
              {submitted && (
                <Button
                  variant="outline"
                  size="sm"
                  iconName="Plus"
                  iconPosition="left"
                  onClick={handleNewInspection}
                >
                  Nueva Inspección
                </Button>
              )}
              <div className="flex items-center gap-2 px-3 py-2 bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-sm)]">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="font-caption text-xs text-[var(--color-text-secondary)]">4 lotes pendientes</span>
              </div>
            </div>
          </div>

          {/* Success Toast */}
          {showSuccess && (
            <div className="flex items-center gap-3 px-4 py-3 bg-green-50 border border-green-200 rounded-[var(--radius-md)] mb-4 shadow-sm">
              <Icon name="CheckCircle2" size={20} color="var(--color-success)" strokeWidth={2} />
              <div>
                <p className="font-caption font-medium text-sm text-green-800">Inspección registrada exitosamente</p>
                <p className="font-caption text-xs text-green-600">
                  Lote {selectedLot?.id_lote} — {formData?.resultado === 'aprobado' ? 'Avanza al siguiente proceso' : 'Enviado a revisión de rechazo'}
                </p>
              </div>
              <button onClick={() => setShowSuccess(false)} className="ml-auto text-green-600 hover:text-green-800">
                <Icon name="X" size={16} color="currentColor" strokeWidth={2} />
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-[var(--color-muted)] p-1 rounded-[var(--radius-md)] w-full sm:w-auto overflow-x-auto">
            {tabs?.map((tab) => (
              <button
                key={tab?.id}
                onClick={() => setActiveTab(tab?.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-[var(--radius-sm)] font-caption text-sm font-medium transition-all duration-200 whitespace-nowrap flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] ${
                  activeTab === tab?.id
                    ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
                style={{ minHeight: '40px' }}
              >
                <Icon name={tab?.icon} size={15} color="currentColor" strokeWidth={2} />
                {tab?.label}
              </button>
            ))}
          </div>

          {/* Tab: Inspección */}
          {activeTab === 'form' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              {/* Left: Lot Selector */}
              <div className="lg:col-span-1 space-y-4">
                <LotSelector selectedLot={selectedLot} onSelect={handleLotSelect} />
              </div>

              {/* Right: Inspection Details */}
              <div className="lg:col-span-2 space-y-4">
                {!selectedLot ? (
                  <div className="flex flex-col items-center justify-center py-16 bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-center px-4">
                    <div className="w-16 h-16 bg-[var(--color-muted)] rounded-full flex items-center justify-center mb-4">
                      <Icon name="ClipboardSearch" size={32} color="var(--color-text-secondary)" strokeWidth={1.5} />
                    </div>
                    <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)] mb-2">
                      Seleccione un Lote
                    </h3>
                    <p className="font-body text-sm text-[var(--color-text-secondary)] max-w-xs">
                      Elija un lote de la lista de pendientes para iniciar el registro de inspección.
                    </p>
                  </div>
                ) : (
                  <>
                    <LotInfoCard lot={selectedLot} processHistory={PROCESS_HISTORY} />

                    {!submitted ? (
                      <>
                        <InspectionForm
                          formData={formData}
                          onChange={handleFormChange}
                          onSubmit={handleSubmit}
                          lotQuantity={selectedLot?.cantidad}
                          submitting={submitting}
                        />
                        <PhotoEvidence />
                      </>
                    ) : (
                      <>
                        {/* Submitted Summary */}
                        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
                          <div className="flex items-center gap-3 mb-4">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${formData?.resultado === 'aprobado' ? 'bg-green-100' : 'bg-red-100'}`}>
                              <Icon
                                name={formData?.resultado === 'aprobado' ? 'CheckCircle2' : 'XCircle'}
                                size={22}
                                color={formData?.resultado === 'aprobado' ? 'var(--color-success)' : 'var(--color-error)'}
                                strokeWidth={2}
                              />
                            </div>
                            <div>
                              <p className="font-heading font-semibold text-sm text-[var(--color-text-primary)]">
                                Inspección Registrada — {formData?.resultado === 'aprobado' ? 'APROBADO' : 'SCRAP'}
                              </p>
                              <p className="font-caption text-xs text-[var(--color-text-secondary)]">
                                {formData?.piezas_buenas || 0} buenas · {formData?.piezas_scrap || 0} scrap
                              </p>
                            </div>
                          </div>
                          {formData?.comentarios && (
                            <p className="font-body text-sm text-[var(--color-text-secondary)] bg-[var(--color-muted)] rounded-[var(--radius-sm)] p-3">
                              {formData?.comentarios}
                            </p>
                          )}
                        </div>
                        <PhotoEvidence />
                        <DigitalSignature
                          onSign={handleSign}
                          signed={signed}
                          signedBy={signedBy}
                          signedAt={signedAt}
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Tab: Batch */}
          {activeTab === 'batch' && (
            <div className="max-w-2xl">
              <BatchInspectionMode />
            </div>
          )}

          {/* Tab: History */}
          {activeTab === 'history' && (
            <div className="max-w-3xl">
              <InspectionHistory />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}