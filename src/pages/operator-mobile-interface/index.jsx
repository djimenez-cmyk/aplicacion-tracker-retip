import React, { useState, useCallback, useEffect } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import NotificationAlertBar from 'components/ui/NotificationAlertBar';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { useLocation } from 'react-router-dom';

import ScannerInterface from './components/ScannerInterface';
import LotInfoCard from './components/LotInfoCard';
import ProcessTimer from './components/ProcessTimer';
import ActionButtons from './components/ActionButtons';
import OperationLog from './components/OperationLog';
import SuccessFeedback from './components/SuccessFeedback';
import { supabase } from 'lib/supabase';

export default function OperatorMobileInterface() {
  const [currentLot, setCurrentLot] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [processActive, setProcessActive] = useState(false);
  const [processStartTime, setProcessStartTime] = useState(null);
  const [operationLogs, setOperationLogs] = useState([]);
  const [feedback, setFeedback] = useState({ message: '', type: 'success' });
  const [view, setView] = useState('scanner'); // 'scanner' | 'lot'
  const [sessionStats, setSessionStats] = useState({ scanned: 0, completed: 0, scraps: 0 });
  const [refreshKey, setRefreshKey] = useState(0);

  const location = useLocation();

  const showFeedback = useCallback((message, type = 'success') => {
    setFeedback({ message, type });
  }, []);

  const addLog = useCallback((type, lotId, details) => {
    setOperationLogs(prev => [...prev, {
      id: Date.now(),
      type,
      lotId,
      details,
      timestamp: new Date()?.toISOString(),
    }]);
  }, []);

  // Auto-load lot when navigating from matrix view
  /*
  useEffect(() => {
    const preselected = location?.state?.preselectedLot;
    if (preselected) {
      setCurrentLot(preselected);
      setView('lot');
      setSessionStats(prev => ({ ...prev, scanned: prev?.scanned + 1 }));
    }
  }, []);
  */


  /*
  const checkActiveProcess = useCallback(async (lot) => {
    if (!lot?.lineaPedidoId) return null;
    try {
      // Fetch all inicio records for this linea_pedido
      const { data: inicioRecords } = await supabase
        ?.from('operador_registros')
        ?.select('id, proceso_id, accion, created_at')
        ?.eq('linea_pedido_id', lot?.lineaPedidoId)
        ?.eq('accion', 'inicio');

      if (!inicioRecords || inicioRecords?.length === 0) return null;

      // Fetch all termino records for this linea_pedido
      const { data: terminoRecords } = await supabase
        ?.from('operador_registros')
        ?.select('proceso_id')
        ?.eq('linea_pedido_id', lot?.lineaPedidoId)
        ?.eq('accion', 'termino');

      const completedProcessIds = new Set(terminoRecords?.map(r => r?.proceso_id) || []);

      // Find an inicio record whose proceso_id does NOT have a termino
      const activeInicio = inicioRecords?.find(r => !completedProcessIds?.has(r?.proceso_id));

      if (!activeInicio) return null;

      return activeInicio;
    } catch (_) {
      return null;
    }
  }, []);
  */

  const checkActiveProcess = useCallback(async (lot) => {
    if (!lot?.lineaPedidoId) return null;

    const { data: records } = await supabase?.from('operador_registros')?.select('id, proceso_id, accion, created_at')?.eq('linea_pedido_id', lot?.lineaPedidoId)?.order('created_at', { ascending: false });

    if (!records?.length) return null;

    const lastRecord = records?.[0];

    if (lastRecord?.accion === 'inicio') {
      return lastRecord; // el proceso sigue activo
    }

    return null; // el último fue termino → no hay proceso activo
  }, []);

  useEffect(() => {
    const loadPreselectedLot = async () => {
      const preselected = location?.state?.preselectedLot;

      if (!preselected) return;

      setCurrentLot(preselected);
      setView('lot');
      setSessionStats(prev => ({
        ...prev,
        scanned: prev.scanned + 1
      }));

      const activeInicio = await checkActiveProcess(preselected);

      if (activeInicio) {
        const startTime = new Date(activeInicio.created_at).getTime();

        setProcessActive(true);
        setProcessStartTime(startTime);

        setCurrentLot(prev =>
          prev
            ? {
                ...prev,
                processStartTime: startTime
              }
            : prev
        );

        showFeedback(
          `Lote ${preselected.lote_id} — proceso en curso retomado`,
          'info'
        );

        addLog(
          'start',
          preselected.lote_id,
          'Proceso retomado desde inicio registrado'
        );
      }
    };

    loadPreselectedLot();
  }, [location.state, checkActiveProcess, showFeedback, addLog]);


  const handleScanSuccess = useCallback(async (lot) => {
    setProcessActive(false);
    setProcessStartTime(null);
    setCurrentLot(lot);
    setView('lot');
    setSessionStats(prev => ({ ...prev, scanned: prev?.scanned + 1 }));
    addLog('start', lot?.lote_id, `Lote escaneado — ${lot?.numeroParte} | ${lot?.cliente}`);

    // Check if this lot already has an active (started but not finished) process
    const activeInicio = await checkActiveProcess(lot);
    if (activeInicio) {
      // Resume timer from the original inicio timestamp
      const startTime = new Date(activeInicio?.created_at)?.getTime();
      setProcessActive(true);
      setProcessStartTime(startTime);
      setCurrentLot(prev => prev ? { ...prev, processStartTime: startTime } : prev);
      showFeedback(`Lote ${lot?.lote_id} — proceso en curso retomado`, 'info');
      addLog('start', lot?.lote_id, `Proceso retomado desde inicio registrado`);
    } else {
      showFeedback(`Lote ${lot?.lote_id} escaneado correctamente`, 'success');
    }
  }, [showFeedback, addLog, checkActiveProcess]);

  const handleStartProcess = useCallback(() => {
    const startTime = Date.now();
    setProcessActive(true);
    setProcessStartTime(startTime);
    // Pass startTime into currentLot so ActionButtons can compute duration
    setCurrentLot(prev => prev ? { ...prev, processStartTime: startTime } : prev);
    showFeedback('Proceso iniciado. Temporizador en marcha.', 'info');
    addLog('start', currentLot?.lote_id, `Proceso iniciado: ${currentLot?.herramienta}`);
  }, [currentLot, showFeedback, addLog]);

  const handleCompleteProcess = useCallback(async ({ piezasBuenas, piezasScrap }) => {
    
    const elapsed = processStartTime ? Math.floor((Date.now() - processStartTime) / 1000) : 0;
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    setProcessActive(false);
    setProcessStartTime(null);
    await reloadCurrentLot();
    setRefreshKey(prev => prev + 1);
    setSessionStats(prev => ({ ...prev, completed: prev?.completed + 1 }));
    showFeedback(`Proceso completado — ${piezasBuenas} pzas buenas, ${piezasScrap} scrap`, 'success');
    addLog('complete', currentLot?.lote_id, `Completado en ${mins}m ${secs}s — Buenas: ${piezasBuenas}, Scrap: ${piezasScrap}`);
  }, [currentLot, processStartTime, showFeedback, addLog]);

  const handleReportScrap = useCallback(({ piezasScrap, razon, comentarios }) => {
    setSessionStats(prev => ({ ...prev, scraps: prev?.scraps + 1 }));
    showFeedback(`Scrap reportado: ${piezasScrap} piezas`, 'warning');
    addLog('scrap', currentLot?.lote_id || 'N/A', `Scrap: ${piezasScrap} pzas — ${razon}${comentarios ? ` — ${comentarios}` : ''}`);
  }, [currentLot, showFeedback, addLog]);

  const handleNewScan = useCallback(() => {
    if (processActive) {
      showFeedback('Termine el proceso activo antes de escanear otro lote.', 'error');
      return;
    }
    setCurrentLot(null);
    setView('scanner');
  }, [processActive, showFeedback]);

  const reloadCurrentLot = async () => {
    if (!currentLot?.lineaPedidoId) return;
    const { data } = await supabase?.from('lineas_pedido')?.select('*')?.eq('id', currentLot?.lineaPedidoId)?.single();

    if (data) {
      setCurrentLot(prev => ({
        ...prev,
        ...data
      }));
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      {/*<NotificationAlertBar hasNotifications={true} />*/}
      {/* Page content with top offset for nav + notification bar */}
      <div className="pt-[60px]">

        <main className="px-4 md:px-6 lg:px-8 py-4 md:py-6 max-w-2xl mx-auto">

          {/* Page Header */}
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-[var(--color-primary)] flex items-center justify-center">
                <Icon name="Smartphone" size={22} color="white" strokeWidth={2} />
              </div>
              <div>
                <h1 className="font-heading font-bold text-lg md:text-xl text-[var(--color-text-primary)]">
                  Interfaz Operador
                </h1>
                <p className="font-caption text-xs text-[var(--color-text-secondary)]">
                  Escaneo y control de lotes
                </p>
              </div>
            </div>

            {/* Session Stats */}
            <div className="flex items-center gap-2 md:gap-3">
              {[
                { label: 'Escaneados', value: sessionStats?.scanned, color: 'text-blue-600' },
                { label: 'Completados', value: sessionStats?.completed, color: 'text-green-600' },
                { label: 'Scraps', value: sessionStats?.scraps, color: 'text-red-600' },
              ]?.map((stat) => (
                <div key={stat?.label} className="text-center hidden sm:block">
                  <p className={`font-data text-lg font-bold ${stat?.color}`}>{stat?.value}</p>
                  <p className="font-caption text-xs text-[var(--color-text-secondary)]">{stat?.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex bg-[var(--color-muted)] rounded-xl p-1 mb-4 md:mb-6">
            {[
              { id: 'scanner', label: 'Escáner', icon: 'ScanLine' },
              { id: 'lot', label: 'Lote Activo', icon: 'Package', disabled: !currentLot },
            ]?.map((tab) => (
              <button
                key={tab?.id}
                onClick={() => !tab?.disabled && setView(tab?.id)}
                disabled={tab?.disabled}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-caption text-sm font-medium transition-all duration-200 ${
                  view === tab?.id
                    ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
                    : tab?.disabled
                    ? 'text-[var(--color-text-secondary)] opacity-40 cursor-not-allowed'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
                style={{ minHeight: '44px' }}
              >
                <Icon name={tab?.icon} size={16} color="currentColor" strokeWidth={2} />
                {tab?.label}
                {tab?.id === 'lot' && currentLot && (
                  <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>

          {/* Scanner View */}
          {view === 'scanner' && (
            <div className="flex flex-col gap-4 md:gap-6">
              <ScannerInterface
                onScanSuccess={handleScanSuccess}
                isScanning={isScanning}
                setIsScanning={setIsScanning}
              />
              <OperationLog logs={operationLogs} />
            </div>
          )}

          {/* Lot View */}
          {view === 'lot' && currentLot && (
            <div className="flex flex-col gap-4 md:gap-6">
              {/* Back to scanner */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewScan}
                iconName="ArrowLeft"
                iconPosition="left"
                disabled={processActive}
              >
                Escanear Otro Lote
              </Button>

              {/* Lot Info */}
              <LotInfoCard lot={currentLot} refreshKey={refreshKey} />

              {/* Process Timer */}
              <ProcessTimer
                isActive={processActive}
                startTime={processStartTime}
                estimatedMinutes={currentLot?.tiempoEstimado}
              />

              {/* Action Buttons */}
              <ActionButtons
                lot={currentLot}
                processActive={processActive}
                onStartProcess={handleStartProcess}
                onCompleteProcess={handleCompleteProcess}
                onReportScrap={handleReportScrap}
              />

              {/* Operation Log */}
              <OperationLog logs={operationLogs} />
            </div>
          )}

          {/* Empty lot view fallback */}
          {view === 'lot' && !currentLot && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-16 h-16 rounded-full bg-[var(--color-muted)] flex items-center justify-center">
                <Icon name="Package" size={28} color="var(--color-muted-foreground)" strokeWidth={1.5} />
              </div>
              <p className="font-body text-[var(--color-text-secondary)] text-center">
                No hay lote activo. Escanee un código para comenzar.
              </p>
              <Button variant="default" onClick={() => setView('scanner')} iconName="ScanLine" iconPosition="left">
                Ir al Escáner
              </Button>
            </div>
          )}
        </main>
      </div>
      {/* Success Feedback Toast */}
      <SuccessFeedback
        message={feedback?.message}
        type={feedback?.type}
        onDismiss={() => setFeedback({ message: '', type: 'success' })}
      />
    </div>
  );
}