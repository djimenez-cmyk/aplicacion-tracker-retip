import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import Input from 'components/ui/Input';
import { useAuth } from "contexts/AuthContext";
import { supabase } from 'lib/supabase';

const PRIORITY_LABEL = { alta: 'Alta', media: 'Media', baja: 'Baja' };
const STATUS_LABEL = { en_espera: 'En Espera', en_progreso: 'En Progreso', completado: 'Completado', cancelado: 'Cancelado' };

export default function ScannerInterface({ onScanSuccess, isScanning, setIsScanning }) {
  
  const [manualCode, setManualCode] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [scanError, setScanError] = useState('');
  const [lots, setLots] = useState([]);
  const [loadingLots, setLoadingLots] = useState(true);
  const [allLots, setAllLots] = useState([]);
  const [loadingAllLots, setLoadingAllLots] = useState(true);
  const [lotsError, setLotsError] = useState('');
  const [allLotsError, setAllLotsError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, userProfile, signOut, isAuthenticated } = useAuth();
  /*
  console.log("INFO AUTENT");
  console.log(user);
  console.log(userProfile);
  console.log(signOut);
  console.log(isAuthenticated);
  */

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const scannedRef = useRef(false);

  useEffect(() => {
    fetchLots();
    fetchAllLots();
    return () => {
      stopCamera();
    };
  }, []);

  const fetchAllLots = async () => {
      setLoadingAllLots(true);
      setAllLotsError('');
      try {
      const { data, error } = await supabase
        .from('lineas_pedido')
        .select(`
          id,
          lote_id,
          numero_parte,
          herramienta_id,
          descripcion,
          cantidad,
          cat_prioridades:prioridad_id ( nombre, clave, color ),
          cat_estatus:estatus_id ( nombre, clave, color ),
          documentos_cliente:documento_id (
            documento_id,
            cat_clientes:cliente_id ( nombre )
          ),
          cat_herramientas:herramienta_id ( id, numero_parte, descripcion ),
          operador_registros (
            id,
            user_id,
            accion,
            created_at
          )
        `)
        .not('lote_id', 'is', null)
        .order('created_at', { foreignTable: 'operador_registros', ascending: false })
        .limit(1, { foreignTable: 'operador_registros' });

        const lineas = data?.map(linea => ({
          ...linea,
          activo: linea.operador_registros?.[0]?.accion === 'inicio'
        }));
           
      if (error) throw error;
      setAllLots(lineas || []);
    } catch (err) {
      setAllLotsError('Error al cargar lotes: ' + err?.message);
    } finally {
      setLoadingAllLots(false);
    }
  };
  const fetchLots = async () => {
      setLoadingLots(true);
      setLotsError('');
      try {
      const { data, error } = await supabase
        .from('lineas_pedido')
        .select(`
          id,
          lote_id,
          numero_parte,
          herramienta_id,
          descripcion,
          cantidad,
          cat_prioridades:prioridad_id ( nombre, clave, color ),
          cat_estatus:estatus_id ( nombre, clave, color ),
          documentos_cliente:documento_id (
            documento_id,
            cat_clientes:cliente_id ( nombre )
          ),
          cat_herramientas:herramienta_id ( id, numero_parte, descripcion ),
          operador_registros (
            id,
            user_id,
            accion,
            created_at
          )
        `)
        .not('lote_id', 'is', null)
        .order('created_at', { foreignTable: 'operador_registros', ascending: false })
        .limit(1, { foreignTable: 'operador_registros' });

        const lineasFiltradas = (data || [])
        .filter(linea => linea.operador_registros?.[0]?.user_id === user.id)
        .slice(0, 10);

        const lineas = lineasFiltradas?.map(linea => ({
          ...linea,
          activo: linea.operador_registros?.[0]?.accion === 'inicio'
        }));

        const ordenadas = (lineas || []).sort((a, b) => {
          const fechaA = a.operador_registros?.[0]?.created_at || 0;
          const fechaB = b.operador_registros?.[0]?.created_at || 0;

          return new Date(fechaB) - new Date(fechaA);
        });

        //console.log(ordenadas);
        

      if (error) throw error;
      setLots(lineas || []);
    } catch (err) {
      setLotsError('Error al cargar lotes: ' + err?.message);
    } finally {
      setLoadingLots(false);
    }
  };

  const buildLotObject = (row) => ({
    id: row?.id,
    lote_id: row?.lote_id,
    lineaPedidoId: row?.id,
    herramientaId: row?.herramienta_id,
    numeroParte: row?.numero_parte,
    herramienta: row?.cat_herramientas?.descripcion,
    descripcion: row?.descripcion,
    cliente: row?.documentos_cliente?.cat_clientes?.nombre || 'Sin cliente',
    documentoId: row?.documentos_cliente?.documento_id,
    cantidad: row?.cantidad,
    prioridad: PRIORITY_LABEL?.[row?.cat_prioridades?.clave] || row?.cat_prioridades?.nombre || 'Media',
    prioridadClave: row?.cat_prioridades?.clave || 'media',
    estado: STATUS_LABEL?.[row?.cat_estatus?.clave] || row?.cat_estatus?.nombre || 'En Espera',
    estatusClave: row?.cat_estatus?.clave || 'en_espera',
    estatusId: row?.estatus_id,
    prioridadId: row?.prioridad_id,
  });

  const findLotByCode = useCallback((code) => {
    const normalized = code?.trim()?.toUpperCase();
    return allLots?.find(l => l?.lote_id?.toUpperCase() === normalized) || null;
  }, [allLots]);

  const stopCamera = useCallback(() => {
    if (rafRef?.current) cancelAnimationFrame(rafRef?.current);
    if (streamRef?.current) {
      streamRef?.current?.getTracks()?.forEach(t => t?.stop());
      streamRef.current = null;
    }
    if (videoRef?.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    setIsScanning(false);
    setScanning(false);
    scannedRef.current = false;
  }, [setIsScanning]);

  const scanFrame = useCallback(() => {
    if (scannedRef?.current) return;
    const video = videoRef?.current;
    const canvas = canvasRef?.current;
    if (!video || !canvas || video?.readyState !== video?.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(scanFrame);
      return;
    }
    const ctx = canvas?.getContext('2d');
    canvas.width = video?.videoWidth;
    canvas.height = video?.videoHeight;
    ctx?.drawImage(video, 0, 0, canvas?.width, canvas?.height);
    const imageData = ctx?.getImageData(0, 0, canvas?.width, canvas?.height);
    const code = jsQR(imageData?.data, imageData?.width, imageData?.height, { inversionAttempts: 'dontInvert' });

    if (code?.data) {
      scannedRef.current = true;
      const row = findLotByCode(code?.data);
      stopCamera();
      if (row) {
        setScanError('');
        onScanSuccess(buildLotObject(row));
      } else {
        setScanError(`Código QR "${code?.data}" no encontrado en la base de datos.`);
      }
      return;
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [findLotByCode, stopCamera, onScanSuccess]);

  // ── Camera QR scanning ──────────────────────────────────────────────────────

  const startCamera = async () => {
    setCameraError('');
    scannedRef.current = false;
    try {
      const stream = await navigator.mediaDevices?.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef?.current) {
        videoRef.current.srcObject = stream;
        await videoRef?.current?.play();
      }
      setCameraActive(true);
      setIsScanning(true);
      setScanning(true);
      requestAnimationFrame(scanFrame);
    } catch (err) {
      const msg = err?.name === 'NotAllowedError' ?'Permiso de cámara denegado. Habilite el acceso en su navegador.'
        : err?.name === 'NotFoundError' ?'No se encontró cámara en este dispositivo.' :'No se pudo acceder a la cámara: ' + err?.message;
      setCameraError(msg);
    }
  };

  // ── Manual entry ────────────────────────────────────────────────────────────

  const handleManualSubmit = () => {
    const code = manualCode?.trim()?.toUpperCase();
    if (!code) {
      setScanError('Ingrese un código de lote válido.');
      return;
    }
    const row = findLotByCode(code);
    if (!row) {
      setScanError(`Código "${code}" no encontrado en la base de datos.`);
      return;
    }
    setScanError('');
    setManualCode('');
    setShowManual(false);
    onScanSuccess(buildLotObject(row));
  };

  const handleSelectLot = (row) => {
    setScanError('');
    onScanSuccess(buildLotObject(row));
  };

  // ── Filtered lots list ──────────────────────────────────────────────────────

  const filteredLots = lots?.filter(row => {
    if (!searchQuery) return true;
    const q = searchQuery?.toLowerCase();
    return (
      row?.lote_id?.toLowerCase()?.includes(q) ||
      row?.numero_parte?.toLowerCase()?.includes(q) ||
      row?.herramienta?.toLowerCase()?.includes(q) ||
      row?.documentos_cliente?.cat_clientes?.nombre?.toLowerCase()?.includes(q)
    );
  });

  return (
    <div className="flex flex-col items-center gap-4 md:gap-6">

      {/* ── Camera Viewfinder ── */}
      <div className="relative w-full max-w-sm mx-auto">
        <div
          className={`relative bg-gray-900 rounded-2xl overflow-hidden aspect-square flex items-center justify-center border-4 transition-all duration-300 ${
            cameraActive ? 'border-green-400 shadow-lg shadow-green-400/30' : 'border-[var(--color-border)]'
          }`}
        >
          {/* Corner brackets */}
          {['top-3 left-3', 'top-3 right-3', 'bottom-3 left-3', 'bottom-3 right-3']?.map((pos, i) => (
            <div
              key={i}
              className={`absolute ${pos} w-8 h-8 border-[var(--color-accent)] z-10 ${
                i === 0 ? 'border-t-4 border-l-4 rounded-tl-lg' :
                i === 1 ? 'border-t-4 border-r-4 rounded-tr-lg' :
                i === 2 ? 'border-b-4 border-l-4 rounded-bl-lg' : 'border-b-4 border-r-4 rounded-br-lg'
              }`}
            />
          ))}

          {/* Live camera feed */}
          <video
            ref={videoRef}
            className={`absolute inset-0 w-full h-full object-cover rounded-2xl ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
            playsInline
            muted
          />

          {/* Hidden canvas for QR decoding */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Scanning line animation */}
          {cameraActive && (
            <div
              className="absolute inset-x-4 h-0.5 bg-green-400 shadow-lg shadow-green-400/50 z-20"
              style={{ top: '50%', animation: 'scanLine 2s ease-in-out infinite' }}
            />
          )}

          {/* Idle placeholder */}
          {!cameraActive && (
            <div className="flex flex-col items-center gap-3 z-10">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center">
                <Icon name="ScanLine" size={36} color="var(--color-accent)" strokeWidth={1.5} />
              </div>
              <p className="text-white/70 font-caption text-sm text-center px-4">
                {cameraError ? '' : 'Presione "Escanear QR" para activar la cámara'}
              </p>
            </div>
          )}

          {/* Camera active overlay label */}
          {cameraActive && (
            <div className="absolute bottom-3 left-0 right-0 flex justify-center z-20">
              <span className="bg-black/60 text-green-400 font-caption text-xs px-3 py-1 rounded-full">
                Apunte al código QR del lote
              </span>
            </div>
          )}
        </div>

        {/* Camera error */}
        {cameraError && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
            <Icon name="AlertCircle" size={14} color="#dc2626" strokeWidth={2} className="flex-shrink-0 mt-0.5" />
            <p className="font-caption text-xs text-red-600">{cameraError}</p>
          </div>
        )}

        {/* Scan / Stop button */}
        {!cameraActive ? (
          <Button
            variant="default"
            size="lg"
            fullWidth
            onClick={startCamera}
            iconName="Camera"
            iconPosition="left"
            className="mt-4"
          >
            Escanear QR con Cámara
          </Button>
        ) : (
          <Button
            variant="outline"
            size="lg"
            fullWidth
            onClick={stopCamera}
            iconName="CameraOff"
            iconPosition="left"
            className="mt-4 border-red-300 text-red-600 hover:bg-red-50"
          >
            Detener Cámara
          </Button>
        )}
      </div>

      {/* ── Divider ── */}
      <div className="flex items-center gap-3 w-full max-w-sm">
        <div className="flex-1 h-px bg-[var(--color-border)]" />
        <span className="font-caption text-xs text-[var(--color-text-secondary)]">o ingrese manualmente</span>
        <div className="flex-1 h-px bg-[var(--color-border)]" />
      </div>

      {/* ── Manual entry ── */}
      <div className="w-full max-w-sm">
        {!showManual ? (
          <Button
            variant="outline"
            size="default"
            fullWidth
            onClick={() => { setShowManual(true); setScanError(''); }}
            iconName="Keyboard"
            iconPosition="left"
          >
            Ingresar Código Manual
          </Button>
        ) : (
          <div className="flex flex-col gap-3">
            <Input
              label="Código de Lote"
              type="text"
              placeholder="Ej: LOTE-2026-0001"
              value={manualCode}
              onChange={(e) => { setManualCode(e?.target?.value); setScanError(''); }}
              error={scanError && showManual ? scanError : ''}
              onKeyDown={(e) => e?.key === 'Enter' && handleManualSubmit()}
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="default"
                onClick={() => { setShowManual(false); setScanError(''); setManualCode(''); }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                variant="default"
                size="default"
                onClick={handleManualSubmit}
                iconName="Search"
                iconPosition="left"
                className="flex-1"
                disabled={loadingAllLots}
              >
                Buscar
              </Button>
            </div>
          </div>
        )}

        {/* Error outside manual form */}
        {scanError && !showManual && (
          <p className="font-caption text-xs text-red-600 flex items-center gap-1 mt-2">
            <Icon name="AlertCircle" size={12} color="currentColor" strokeWidth={2} />
            {scanError}
          </p>
        )}
      </div>

      {/* ── Lots list from DB ── */}
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between mb-2">
          <p className="font-caption text-xs text-[var(--color-text-secondary)] font-medium">
            Últimos lotes trabajados ({filteredLots?.length ?? 0}):
          </p>
          <button
            onClick={fetchLots}
            disabled={loadingAllLots}
            className="text-[var(--color-primary)] hover:opacity-70 transition-opacity"
            title="Recargar lotes"
          >
            <Icon
              name={loadingAllLots ? 'Loader' : 'RefreshCw'}
              size={14}
              color="currentColor"
              strokeWidth={2}
              className={loadingAllLots ? 'animate-spin' : ''}
            />
          </button>
        </div>

        {/* Search within list 
        {!loadingLots && lots?.length > 0 && (
          <div className="mb-2">
            <Input
              type="text"
              placeholder="Buscar lote, parte, cliente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e?.target?.value)}
            />
          </div>
        )}
        */}

        {loadingAllLots ? (
          <div className="bg-[var(--color-muted)] rounded-xl p-4 flex items-center justify-center gap-2">
            <Icon name="Loader" size={16} color="var(--color-text-secondary)" strokeWidth={2} className="animate-spin" />
            <span className="font-caption text-xs text-[var(--color-text-secondary)]">Cargando lotes...</span>
          </div>
        ) : lotsError ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3">
            <p className="font-caption text-xs text-red-600">{lotsError}</p>
          </div>
        ) : lots?.length === 0 ? (
          <div className="bg-[var(--color-muted)] rounded-xl p-4 text-center">
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">No hay lotes registrados.</p>
          </div>
        ) : filteredLots?.length === 0 ? (
          <div className="bg-[var(--color-muted)] rounded-xl p-4 text-center">
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">Sin resultados para "{searchQuery}".</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-0.5">
            {filteredLots?.map((row) => {
              const prioColor = row?.cat_prioridades?.clave === 'alta' ?'text-red-600 bg-red-50'
                : row?.cat_prioridades?.clave === 'media' ?'text-amber-600 bg-amber-50' :'text-green-600 bg-green-50';
              const estatusClave = row?.cat_estatus?.clave;
              const estatusColor = estatusClave === 'completado'
                ? 'text-green-700 bg-green-100'
                : estatusClave === 'en_progreso' ?'text-blue-700 bg-blue-100'
                : estatusClave === 'cancelado' ?'text-red-700 bg-red-100' :'text-yellow-700 bg-yellow-100';
              return (
                <button
                  key={row?.id}
                  onClick={() => handleSelectLot(row)}
                  className="w-full text-left bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 hover:border-[var(--color-primary)] hover:shadow-sm transition-all duration-150"
                  style={{ minHeight: '70px' }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-data text-xs font-medium text-[var(--color-primary)] truncate">{row?.lote_id}</span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {/*row?.cat_prioridades?.clave && (
                        <span className={`font-caption text-[10px] px-1.5 py-0.5 rounded-full font-medium ${prioColor}`}>
                          {PRIORITY_LABEL?.[row?.cat_prioridades?.clave] || row?.cat_prioridades?.nombre}
                        </span>
                      )*/}
                      {row?.cat_estatus?.clave && (
                        <span className={`font-caption text-[10px] px-1.5 py-0.5 rounded-full font-medium ${estatusColor}`}>
                          {STATUS_LABEL?.[row?.cat_estatus?.clave] || row?.cat_estatus?.nombre}
                        </span>
                      )}
                      {row?.activo == true && (
                        <span className={`font-caption text-[10px] px-1.5 py-0.5 rounded-full font-medium text-blue-700 bg-blue-100`}>
                          Activo
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="font-body text-xs text-[var(--color-text-secondary)] truncate">
                    {row?.numero_parte} — {row?.cat_herramientas?.descripcion}
                  </p>
                  <p className="font-caption text-[10px] text-[var(--color-text-secondary)] truncate">
                    {row?.documentos_cliente?.cat_clientes?.nombre || 'Sin cliente'} · {row?.cantidad} pzas
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Scan line animation keyframes */}
      <style>{`
        @keyframes scanLine {
          0%   { top: 20%; }
          50%  { top: 80%; }
          100% { top: 20%; }
        }
      `}</style>
    </div>
  );
}