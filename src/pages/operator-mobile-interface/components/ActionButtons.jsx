import React, { useState, useEffect,useRef } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import Input from 'components/ui/Input';
import { supabase } from 'lib/supabase';
import { useAuth } from 'contexts/AuthContext'; 

const BUCKET = "evidencia_procesos";
const DOC_BUCKET = "documentos_procesos";

export default function ActionButtons({ lot, processActive, onStartProcess, onCompleteProcess, onReportScrap }) {
  //console.log(processActive);
  const { user, userProfile } = useAuth();
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [scrapData, setScrapData] = useState({ piezasScrap: '', razon: '', comentarios: '' });
  const [scrapError, setScrapError] = useState('');
  const [completionData, setCompletionData] = useState({ piezasBuenas: '', piezasScrap: '', causaScrapId: '',numeroDocumento:'' });
  const [completionError, setCompletionError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // Catálogo de causas de scrap
  const [causasScrap, setCausasScrap] = useState([]);

  // Process route state
  const [processos, setProcesos] = useState([]);
  const [completedProcessIds, setCompletedProcessIds] = useState(new Set());
  const [loadingProcessos, setLoadingProcessos] = useState(false);
  const [currentProcess, setCurrentProcess] = useState(null);

  // Document state
  const [currentProcessDocumento,setCurrentProcessDocumento] = useState(null);
  const [showDocModal,setShowDocModal] = useState(null);
  const [docs, setDocs] = useState([]);
  const [docUploadError,setDocUploadError] = useState(null);
  const [uploadingDoc,setUploadingDoc] = useState(null);
   
   
  

  // Max pieces for current process: lot quantity minus scrap from previous completed processes
  const [maxPiezas, setMaxPiezas] = useState(null);
  // Pending pieces: expected pieces for current process (may be less than lot quantity if previous process had pending)
  const [expectedPiezas, setExpectedPiezas] = useState(null);

  // Role / permission validation
  const [hasRoleAccess, setHasRoleAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);

  const fileInputRef = useRef(null);
  const docFileInputRef = useRef(null);

  // Check role access whenever currentProcess or userProfile changes
  useEffect(() => {
    const checkAccess = async () => {
      if (!currentProcess?.id) {
        setHasRoleAccess(false);
        setCurrentProcessDocumento(false);
        return;
      }
      setCheckingAccess(true);
      try {
        // 1. Fetch the process's assigned rol_id and documento flag
        const { data: procData } = await supabase
          ?.from('cat_procesos')
          ?.select('rol_id, documento')
          ?.eq('id', currentProcess?.id)
          ?.single();

        const processRolId = procData?.rol_id;
        setCurrentProcessDocumento(procData?.documento ?? false);

        // If process has no role restriction, allow everyone
        if (!processRolId) {
          setHasRoleAccess(true);
          setCheckingAccess(false);
          return;
        }

        // 2. Check if user's rol_id matches the process's rol_id
        const userRolId = userProfile?.rol_id;
        if (userRolId && userRolId === processRolId) {
          setHasRoleAccess(true);
          setCheckingAccess(false);
          return;
        }

        // 3. Check special permissions in cat_permisos_especiales
        if (user?.id) {
          const { data: permData } = await supabase
            ?.from('cat_permisos_especiales')
            ?.select('id')
            ?.eq('usuario_id', user?.id)
            ?.eq('proceso_id', currentProcess?.id)
            ?.eq('activo', true)
            ?.maybeSingle();

          if (permData) {
            setHasRoleAccess(true);
            setCheckingAccess(false);
            return;
          }
        }

        setHasRoleAccess(false);
      } catch (_) {
        // On error, allow access to avoid blocking operators
        setHasRoleAccess(true);
      } finally {
        setCheckingAccess(false);
      }
    };

    checkAccess();
  }, [currentProcess?.id, userProfile?.rol_id, user?.id]);

 

  // Fetch process route and completed processes when lot changes
  useEffect(() => {
    if (lot?.herramientaId) {
      fetchProcessRoute(lot?.herramientaId, lot?.lineaPedidoId,lot?.cantidad);
    } else {
      setProcesos([]);
      setCompletedProcessIds(new Set());
      setCurrentProcess(null);
      setMaxPiezas(null);
      setExpectedPiezas(null);
    }
  }, [lot?.herramientaId, lot?.lineaPedidoId]);

  // Fetch causas de scrap from DB
  useEffect(() => {
    const fetchCausasScrap = async () => {
      const { data } = await supabase
        ?.from('cat_causa_scrap')
        ?.select('id, clave, descripcion')
        ?.eq('activo', true)
        ?.order('orden', { ascending: true });
      if (data) setCausasScrap(data);
    };
    fetchCausasScrap();
  }, []);


  const fetchDocs = async () => {
    if (!lot?.lineaPedidoId || !currentProcess?.id) return;

    const { data, error } = await supabase
      .from('documentos_procesos')
      .select('*')
      .eq('linea_pedido_id', lot.lineaPedidoId)
      .eq('proceso_id', currentProcess.id);

    if (error) {
      console.error(error);
      return;
    }

    const formattedDocs = data.map(doc => ({
      id: doc.id,
      name: doc.nombre,
      src: doc.url,
      isImage: doc.url?.match(/\.(jpeg|jpg|png|gif|webp)$/i),
      uploaded: true,
    }));

    setDocs(formattedDocs);
  };

  useEffect(() => {
    if (showDocModal) {
      fetchDocs();
    }
  }, [showDocModal]);

  const SCRAP_REASONS = causasScrap?.map(c => ({ value: c?.id, label: c?.descripcion }));

  const fetchProcessRoute = async (herramientaId, lineaPedidoId,cantidadLote) => {
    setLoadingProcessos(true);
    try {
      // Fetch ordered process route for this tool
      const { data: routeData, error: routeError } = await supabase
        ?.from('herramienta_procesos')
        ?.select('orden, cat_procesos:proceso_id ( id, nombre, tipo )')
        ?.eq('herramienta_id', herramientaId)
        ?.order('orden', { ascending: true });

      if (routeError || !routeData) return;

      const route = routeData?.map(r => ({ ...r?.cat_procesos, orden: r?.orden }));
      setProcesos(route);

      let completedIds = new Set();
      let inProgressProcessId = null;
      // Map: proceso_id -> { piezasBuenas, piezasScrap } for termino records
      const terminoMap = {};
      // Map: proceso_id -> count of termino records (for pending detection)
      const terminoCountMap = {};

      if (lineaPedidoId) {
        const { data: registros } = await supabase
          ?.from('operador_registros')
          ?.select('proceso_id, accion, piezas_buenas, piezas_scrap')
          ?.eq('linea_pedido_id', lineaPedidoId)
          ?.in('accion', ['inicio', 'termino']);

        if (registros) {
          const inicioIds = new Set();
          registros?.forEach(r => {
            if (r?.accion === 'termino' && r?.proceso_id) {
              completedIds?.add(r?.proceso_id);
              // Accumulate termino data per process (sum all termino records for same process)
              if (!terminoMap?.[r?.proceso_id]) {
                terminoMap[r?.proceso_id] = { piezasBuenas: 0, piezasScrap: 0, count: 0 };
              }
              terminoMap[r?.proceso_id].piezasBuenas += r?.piezas_buenas || 0;
              terminoMap[r?.proceso_id].piezasScrap += r?.piezas_scrap || 0;
              terminoMap[r?.proceso_id].count += 1;
            }
            if (r?.accion === 'inicio' && r?.proceso_id) inicioIds?.add(r?.proceso_id);
          });
          // A process is "in progress" if it has inicio but NOT termino
          for (const pid of inicioIds) {
            if (!completedIds?.has(pid)) {
              inProgressProcessId = pid;
              break;
            }
          }
        }
      }
      setCompletedProcessIds(completedIds);

      // If there's already an in-progress process, set it as currentProcess
      if (inProgressProcessId) {
        const inProgressProc = route?.find(p => p?.id === inProgressProcessId);
        setCurrentProcess(inProgressProc || null);
        // Calculate max pieces for in-progress process
        if (inProgressProc) {
          computeMaxPiezas(route, inProgressProc, terminoMap, cantidadLote || 0);
        }
        return;
      }

      // Determine the next startable process
      // Logic: find first non-external, non-completed process whose previous step is done
      // BUT also handle "pending" case: if previous process termino (buenas+scrap) < expected,
      // the same process can be started again for the remaining pieces
      let eligible = null;
      for (let i = 0; i < route?.length; i++) {
        const proc = route?.[i];
        if (proc?.tipo === 'Externo') continue;
        const expectedForThisProc = computeExpectedForProcess(route, proc, terminoMap, cantidadLote  || 0);
        const actualBuenas = terminoMap?.[proc?.id]?.piezasBuenas || 0;
        const actualScrap = terminoMap?.[proc?.id]?.piezasScrap || 0;
        const actualTotal = actualBuenas + actualScrap;
        const isFullyDone = completedIds?.has(proc?.id) && actualTotal >= expectedForThisProc;

        if (!isFullyDone) {
          // Check if previous process is fully done (or it's the first process)
          const prevProc = i > 0 ? route?.[i - 1] : null;
          if (!prevProc) {
            // First process — always eligible if not fully done
            eligible = proc;
            break;
          }
          const prevExpected = computeExpectedForProcess(route, prevProc, terminoMap, cantidadLote || 0);
          const prevBuenas = terminoMap?.[prevProc?.id]?.piezasBuenas || 0;
          const prevScrap = terminoMap?.[prevProc?.id]?.piezasScrap || 0;
          const prevTotal = prevBuenas + prevScrap;
          const prevFullyDone = completedIds?.has(prevProc?.id) && prevTotal >= prevExpected;
          if (prevFullyDone) {
            eligible = proc;
            break;
          }
        }
      }
      setCurrentProcess(eligible);
      if (eligible) {
        computeMaxPiezas(route, eligible, terminoMap, lot?.cantidad || 0);
      } else {
        setMaxPiezas(null);
        setExpectedPiezas(null);
      }
    } catch (_) {
      // silent
    } finally {
      setLoadingProcessos(false);
    }
  };

  /**
   * Compute the expected pieces for a given process step.
   * - For the first process: lot quantity
   * - For subsequent processes: piezas_buenas from the previous process's termino records
   *   (only good pieces advance to the next process)
   */
  const computeExpectedForProcess = (route, proc, terminoMap, lotCantidad) => {
    const idx = route?.findIndex(p => p?.id === proc?.id);
    if (idx <= 0) return lotCantidad;
    const prevProc = route?.[idx - 1];
    if (!prevProc) return lotCantidad;
    // Only good pieces from the previous process are available for this process
    return terminoMap?.[prevProc?.id]?.piezasBuenas || lotCantidad;
  };

  /**
   * Compute max pieces for the current process and set state.
   * maxPiezas = expected pieces for this process - already registered (buenas + scrap) for this process
   * (handles the case where process is being restarted for pending pieces)
   */
  const computeMaxPiezas = (route, proc, terminoMap, lotCantidad) => {
    const expected = computeExpectedForProcess(route, proc, terminoMap, lotCantidad);
    // If this process already has some termino records (pending case), subtract already registered (buenas + scrap)
    const alreadyRegisteredBuenas = terminoMap?.[proc?.id]?.piezasBuenas || 0;
    const alreadyRegisteredScrap = terminoMap?.[proc?.id]?.piezasScrap || 0;
    const alreadyTotal = alreadyRegisteredBuenas + alreadyRegisteredScrap;
    const remaining = expected - alreadyTotal;
    setExpectedPiezas(expected);
    setMaxPiezas(remaining > 0 ? remaining : expected);
  };

  const getEnProgresoEstatusId = async () => {
    const { data } = await supabase?.from('cat_estatus')?.select('id')?.eq('clave', 'en_progreso')?.single();
    return data?.id || null;
  };

  const getCompletadoEstatusId = async () => {
    const { data } = await supabase?.from('cat_estatus')?.select('id')?.eq('clave', 'completado')?.single();
    return data?.id || null;
  };

  const handleStartConfirm = async () => {
    setSaving(true);
    try {
      await supabase?.from('operador_registros')?.insert({
        linea_pedido_id: lot?.lineaPedidoId,
        lote_id: lot?.lote_id,
        proceso_id: currentProcess?.id || null,
        accion: 'inicio',
        user_id: user?.id || null,
      });

      const estatusId = await getEnProgresoEstatusId();
      if (estatusId && lot?.lineaPedidoId) {
        await supabase?.from('lineas_pedido')?.update({ estatus_id: estatusId })?.eq('id', lot?.lineaPedidoId);
      }

      setConfirmDialog(null);
      onStartProcess();
    } catch (err) {
      console.error('Error al iniciar proceso:', err);
      setConfirmDialog(null);
      onStartProcess();
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteConfirm = async () => {
    const buenas = parseInt(completionData?.piezasBuenas);
    const scrap = parseInt(completionData?.piezasScrap) || 0;
    if (!completionData?.piezasBuenas || isNaN(buenas) || buenas < 0) {
      setCompletionError('Ingrese una cantidad válida de piezas buenas.');
      return;
    }

    // If scrap > 0, require causa scrap
    if (scrap > 0 && !completionData?.causaScrapId) {
      setCompletionError('Seleccione la causa del scrap.');
      return;
    }

    // Validate against max pieces
    const effectiveMax = maxPiezas !== null ? maxPiezas : (lot?.cantidad || 9999);
    if (buenas + scrap > effectiveMax) {
      setCompletionError(`La suma de piezas buenas y scrap no puede exceder ${effectiveMax} piezas.`);
      return;
    }

    setCompletionError('');
    setSaving(true);
    try {
      const elapsed = lot?.processStartTime
        ? Math.floor((Date.now() - lot?.processStartTime) / 1000)
        : null;

      await supabase?.from('operador_registros')?.insert({
        linea_pedido_id: lot?.lineaPedidoId,
        lote_id: lot?.lote_id,
        proceso_id: currentProcess?.id || null,
        accion: 'termino',
        piezas_buenas: buenas,
        piezas_scrap: scrap,
        duracion_segundos: elapsed,
        user_id: user?.id || null,
        ...(scrap > 0 && completionData?.causaScrapId ? { causa_scrap_id: completionData?.causaScrapId } : {}),
      });
      await supabase?.from('lineas_pedido')?.update({
          numero_documento: completionData.numeroDocumento,
          lote_id: lot?.lote_id,})
        ?.eq('id', lot?.lineaPedidoId);
      // Check if ALL processes in the route are now completed (with no pending pieces)
      if (lot?.lineaPedidoId && lot?.herramientaId) {
        const { data: routeData } = await supabase
          ?.from('herramienta_procesos')
          ?.select('proceso_id, orden, cat_procesos:proceso_id ( tipo )')
          ?.eq('herramienta_id', lot?.herramientaId)
          ?.order('orden', { ascending: true });

        const { data: terminoRegistros } = await supabase
          ?.from('operador_registros')
          ?.select('proceso_id, piezas_buenas, piezas_scrap')
          ?.eq('linea_pedido_id', lot?.lineaPedidoId)
          ?.eq('accion', 'termino');

        // Build termino map
        const tMap = {};
        terminoRegistros?.forEach(r => {
          if (!tMap?.[r?.proceso_id]) tMap[r?.proceso_id] = { piezasBuenas: 0, piezasScrap: 0 };
          tMap[r?.proceso_id].piezasBuenas += r?.piezas_buenas || 0;
          tMap[r?.proceso_id].piezasScrap += r?.piezas_scrap || 0;
        });

        // Check if all processes have their expected pieces fulfilled
        // A process is done when buenas + scrap >= expected (all pieces accounted for)
        // and only buenas flow to the next process
        let allDone = true;
        const route = routeData?.map(r => ({ ...r?.cat_procesos, proceso_id: r?.proceso_id, orden: r?.orden }));
        for (let i = 0; i < route?.length; i++) {
          const proc = route?.[i];
          const pid = proc?.proceso_id;
          if (!tMap?.[pid]) { allDone = false; break; }
          // Expected for this process: lot quantity for first, piezas_buenas of previous for rest
          const expected = i === 0
            ? (lot?.cantidad || 0)
            : (tMap?.[route?.[i - 1]?.proceso_id]?.piezasBuenas || 0);
          const total = (tMap?.[pid]?.piezasBuenas || 0) + (tMap?.[pid]?.piezasScrap || 0);
          if (total < expected) { allDone = false; break; }
        }

        if (allDone) {
          const estatusId = await getCompletadoEstatusId();
          if (estatusId) {
            await supabase?.from('lineas_pedido')?.update({ estatus_id: estatusId })?.eq('id', lot?.lineaPedidoId);
          }
        }
      }

      setConfirmDialog(null);
      onCompleteProcess({ piezasBuenas: buenas, piezasScrap: scrap });
      setCompletionData({ piezasBuenas: '', piezasScrap: '', causaScrapId: '', numeroDocumento: '' });
      setCompletionError('');
      // Refresh process route after completion
      if (lot?.herramientaId) fetchProcessRoute(lot?.herramientaId, lot?.lineaPedidoId);
    } catch (err) {
      console.error('Error al terminar proceso:', err);
      setConfirmDialog(null);
      onCompleteProcess({ piezasBuenas: buenas, piezasScrap: scrap });
      setCompletionData({ piezasBuenas: '', piezasScrap: '', causaScrapId: '', numeroDocumento: '' });
      setCompletionError('');
    } finally {
      setSaving(false);
    }
  };

  const handleScrapConfirm = async () => {
    const qty = parseInt(scrapData?.piezasScrap);
    if (!scrapData?.piezasScrap || isNaN(qty) || qty <= 0) {
      setScrapError('Ingrese una cantidad válida mayor a 0.');
      return;
    }
    if (!scrapData?.razon) {
      setScrapError('Seleccione una razón de scrap.');
      return;
    }
    setScrapError('');
    setSaving(true);
    try {
      await supabase?.from('operador_registros')?.insert({
        linea_pedido_id: lot?.lineaPedidoId || null,
        lote_id: lot?.id || 'N/A',
        proceso_id: currentProcess?.id || null,
        accion: 'scrap',
        piezas_scrap: qty,
        razon_scrap: scrapData?.razon,
        comentarios: scrapData?.comentarios || null,
        user_id: user?.id || null,
      });

      setConfirmDialog(null);
      onReportScrap({ piezasScrap: qty, razon: scrapData?.razon, comentarios: scrapData?.comentarios });
      setScrapData({ piezasScrap: '', razon: '', comentarios: '' });
    } catch (err) {
      console.error('Error al reportar scrap:', err);
      setConfirmDialog(null);
      onReportScrap({ piezasScrap: qty, razon: scrapData?.razon, comentarios: scrapData?.comentarios });
      setScrapData({ piezasScrap: '', razon: '', comentarios: '' });
    } finally {
      setSaving(false);
    }
  };

  // Determine button state
  const canStart = !processActive && !!currentProcess && !loadingProcessos && hasRoleAccess && !checkingAccess;
  const startButtonLabel = loadingProcessos || checkingAccess
    ? 'Cargando...'
    : !currentProcess
    ? (processos?.length === 0 ? 'Sin ruta de proceso' : 'Sin proceso disponible')
    : !hasRoleAccess
    ? `Sin permiso: ${currentProcess?.nombre}`
    : `Iniciar: ${currentProcess?.nombre}`;

  // Effective max for display
  const effectiveMax = maxPiezas !== null ? maxPiezas : lot?.cantidad;

  const uploadFileToStorage = async (file) => {
    const ext = file?.name?.split(".")?.pop();
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000);
    const folder = lot?.lote_id ? `lote-${lot?.lote_id}` : "sin-lote";
    const storagePath = `${folder}/${timestamp}-${random}.${ext}`;

    const { error } = await supabase?.storage?.from(BUCKET)?.upload(storagePath, file, { cacheControl: "3600", upsert: false });

    if (error) throw error;
    return storagePath;
  };

  const getSignedUrl = async (storagePath) => {
    const { data, error } = await supabase?.storage?.from(BUCKET)?.createSignedUrl(storagePath, 3600);
    if (error) throw error;
    return data?.signedUrl;
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length) return;

    setUploading(true);
    setUploadError(null);

    const tempPhotos = files?.map(file => ({
      id: crypto.randomUUID(),
      src: URL.createObjectURL(file), 
      name: file?.name,
      uploaded: false,
    }));


    setPhotos(prev => [...prev, ...tempPhotos]);

    for (let i = 0; i < files?.length; i++) {
      const file = files?.[i];
      const tempPhoto = tempPhotos?.[i];

      try {
        const storagePath = await uploadFileToStorage(file);
        const signedUrl = await getSignedUrl(storagePath);

        const { error } = await supabase?.from('evidencias_procesos')?.insert({
            linea_pedido_id: lot?.lineaPedidoId,
            proceso_id: currentProcess?.id,
            url: signedUrl,
            storage_path: storagePath,
          });

        if (error) throw error;

        setPhotos(prev =>
          prev?.map(p =>
            p?.id === tempPhoto?.id
              ? {
                  ...p,
                  src: signedUrl,
                  storagePath,
                  uploaded: true,
                }
              : p
          )
        );

      } catch (err) {
        console.error(err);
        setUploadError(`Error al subir ${file?.name}`);


        setPhotos(prev => prev?.filter(p => p?.id !== tempPhoto?.id));
      }
    }

    setUploading(false);
    e.target.value = "";
  };

  const loadPhotos = async () => {
    if (!lot?.lineaPedidoId || !currentProcess?.id) return;

    try {
      const { data, error } = await supabase?.from('evidencias_procesos')?.select('*')?.eq('linea_pedido_id', lot?.lineaPedidoId)?.eq('proceso_id', currentProcess?.id)?.order('created_at', { ascending: false });

      if (error) throw error;

      const formatted = (data || [])?.map((item) => ({
        id: item?.id,
        src: item?.url,
        storagePath: item?.storage_path,
        uploaded: true,
      }));

      setPhotos(formatted);

    } catch (err) {
      console.error('Error cargando fotos:', err);
    }
  };


  const removePhoto = async (photo) => {
    if (!photo?.uploaded) {
      setPhotos(prev => prev?.filter(p => p?.id !== photo?.id));
      return;
    }

    try {
      if (photo?.storagePath) {
        const { error: storageError } = await supabase?.storage?.from(BUCKET)?.remove([photo?.storagePath]);

        if (storageError) throw storageError;
      }

      if (photo?.id) {
        const { error: dbError } = await supabase?.from('evidencias_procesos')?.delete()?.eq('id', photo?.id);

        if (dbError) throw dbError;
      }

      setPhotos(prev => prev?.filter(p => p?.id !== photo?.id));

    } catch (err) {
      console.error(err);
      setUploadError('Error al eliminar la foto');
    }
  };

  const handleDocFileSelect = async (e) => {
    const files = Array.from(e?.target?.files || []);
    if (!files?.length) return;

    setUploadingDoc(true);
    setDocUploadError(null);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const tempDoc = {
        id: crypto.randomUUID(),
        name: file.name,
        isImage: file.type.startsWith('image/'),
        src: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        uploaded: false,
      };
      setDocs(prev => [...prev, tempDoc]);

      try {
        const ext = file.name.split('.').pop();
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 100000);
        const folder = lot?.lote_id ? `lote-${lot?.lote_id}` : 'sin-lote';
        const storagePath = `${folder}/${timestamp}-${random}.${ext}`;

        const { error: storageError } = await supabase?.storage?.from(DOC_BUCKET)?.upload(storagePath, file, { cacheControl: '3600', upsert: false });
        if (storageError) throw storageError;

        const { data: signedData, error: signedError } = await supabase?.storage?.from(DOC_BUCKET)?.createSignedUrl(storagePath, 3600);
        if (signedError) throw signedError;

        const { error: dbError } = await supabase?.from('documentos_procesos')?.insert({
          linea_pedido_id: lot?.lineaPedidoId,
          proceso_id: currentProcess?.id,
          url: signedData?.signedUrl,
          storage_path: storagePath,
          nombre: file.name,
        });
        if (dbError) throw dbError;

        setDocs(prev => prev.map(d => d.id === tempDoc.id ? { ...d, src: signedData?.signedUrl || d.src, uploaded: true } : d));
      } catch (err) {
        console.error(err);
        setDocUploadError(`Error al subir ${file.name}`);
        setDocs(prev => prev.filter(d => d.id !== tempDoc.id));
      }
    }

    setUploadingDoc(false);
    e.target.value = '';
  };

  const removeDoc = async (doc) => {
    if (!doc?.uploaded) {
      setDocs(prev => prev.filter(d => d.id !== doc.id));
      return;
    }
    try {
      if (doc?.storagePath) {
        await supabase?.storage?.from(DOC_BUCKET)?.remove([doc.storagePath]);
      }
      if (doc?.id) {
        await supabase?.from('documentos_procesos')?.delete()?.eq('id', doc.id);
      }
      setDocs(prev => prev.filter(d => d.id !== doc.id));
    } catch (err) {
      console.error(err);
      setDocUploadError('Error al eliminar el documento');
    }
  };

  const isExternalProcess = currentProcess?.tipo === 'Externo';
  
  return (
    <>
      {/* Process Route Status (compact) */}
      {processos?.length > 0 && (
        <div className="bg-[var(--color-muted)] rounded-xl p-3 mb-1">
          <p className="font-caption text-xs text-[var(--color-text-secondary)] font-medium mb-2 flex items-center gap-1.5">
            <Icon name="Route" size={12} color="currentColor" strokeWidth={2} />
            Estado de Procesos
          </p>
          <div className="flex flex-wrap gap-1.5">
            {processos?.map((proc, idx) => {
              const isCompleted = completedProcessIds?.has(proc?.id);
              const isCurrent = currentProcess?.id === proc?.id;
              const isRunning = isCurrent && processActive;
              const isExterno = proc?.tipo === 'Externo';
              return (
                <div key={proc?.id || idx} className="flex items-center gap-1">
                  <div className={`flex items-center gap-1 rounded-lg px-2 py-1 border text-[10px] font-caption ${
                    isCompleted
                      ? 'bg-green-50 border-green-200 text-green-700'
                      : isRunning
                      ? 'bg-sky-50 border-sky-400 text-sky-700 ring-1 ring-sky-400'
                      : isCurrent
                      ? 'bg-blue-50 border-blue-300 text-blue-700 ring-1 ring-blue-400'
                      : isExterno
                      ? 'bg-amber-50 border-amber-200 text-amber-600' :'bg-gray-50 border-gray-200 text-gray-400'
                  }`}>
                    {isRunning ? (
                      <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse inline-block mr-0.5" />
                    ) : (
                      <Icon
                        name={isCompleted ? 'CheckCircle2' : isCurrent ? 'Play' : isExterno ? 'ExternalLink' : 'Lock'}
                        size={10}
                        color="currentColor"
                        strokeWidth={2}
                      />
                    )}
                    {proc?.nombre}
                    {isExterno && (
                      <span className="text-[9px] text-amber-600 bg-amber-100 px-1 rounded ml-0.5">Ext</span>
                    )}
                    {isRunning && (
                      <span className="text-[9px] text-sky-600 bg-sky-100 px-1 rounded ml-0.5">Activo</span>
                    )}
                  </div>
                  {idx < processos?.length - 1 && (
                    <Icon name="ChevronRight" size={10} color="var(--color-text-secondary)" strokeWidth={2} />
                  )}
                </div>
              );
            })}
          </div>
          {/* Show max pieces info for current process */}
          {currentProcess && effectiveMax !== null && !processActive && (
            <div className="mt-2 flex items-center gap-1.5">
              <Icon name="Info" size={11} color="var(--color-text-secondary)" strokeWidth={2} />
              <p className="font-caption text-[10px] text-[var(--color-text-secondary)]">
                Máx. piezas para <span className="font-medium text-[var(--color-text-primary)]">{currentProcess?.nombre}</span>: <span className="font-data font-semibold text-[var(--color-primary)]">{effectiveMax}</span>
              </p>
            </div>
          )}
        </div>
      )}
      {/* Action Buttons */}
      <div className="grid grid-cols-1 gap-3 md:gap-4">

        {/* Role access warning */}
        {currentProcess && !checkingAccess && !hasRoleAccess && (
          <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <Icon name="ShieldAlert" size={16} color="#d97706" strokeWidth={2} className="mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-caption text-xs font-semibold text-amber-800">Sin permiso para este proceso</p>
              <p className="font-caption text-xs text-amber-700 mt-0.5">
                Tu rol no coincide con el rol requerido para <span className="font-medium">{currentProcess?.nombre}</span>. Contacta a tu supervisor o solicita un permiso especial.
              </p>
            </div>
          </div>
        )}

        <button
          onClick={() => canStart && setConfirmDialog('start')}
          disabled={!canStart}
          className={`w-full flex items-center justify-center gap-3 rounded-2xl py-4 md:py-5 font-heading font-semibold text-lg transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 ${
            canStart
              ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/30 border-2 border-green-500'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200'
          }`}
          style={{ minHeight: '64px' }}
        >
          {loadingProcessos || checkingAccess ? (
            <Icon name="Loader" size={22} color="currentColor" strokeWidth={2} className="animate-spin" />
          ) : canStart ? (
            <Icon name="Play" size={24} color="currentColor" strokeWidth={2.5} />
          ) : (
            <Icon name={currentProcess && !hasRoleAccess ? 'ShieldOff' : 'Lock'} size={22} color="currentColor" strokeWidth={2} />
          )}
          <span className="truncate max-w-[220px]">{startButtonLabel}</span>
        </button>

        <button
          disabled={!processActive || !hasRoleAccess}
          onClick={async () => {
            setPhotos([]);
            setShowPhotoModal(true);
            await loadPhotos();
          }}
          className={`w-full flex items-center justify-center gap-3 rounded-2xl py-4 md:py-5 font-heading font-semibold text-lg transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 ${
            !processActive || !hasRoleAccess
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200' :'bg-indigo-100 hover:bg-indigo-200 text-indigo-800 shadow-lg shadow-indigo-200/50 border-2 border-indigo-300'
          }`}
          style={{ minHeight: '64px' }}
        >
          <Icon name="CheckCircle" size={24} color="currentColor" strokeWidth={2.5} />
          Agregar Fotos
        </button>

        {/* Agregar Documento — only shown when currentProcess.documento === true */}
        {currentProcessDocumento && (
          <button
            disabled={!processActive || !hasRoleAccess}
            onClick={() => {
              setDocUploadError(null);
              setShowDocModal(true);
            }}
            className={`w-full flex items-center justify-center gap-3 rounded-2xl py-4 md:py-5 font-heading font-semibold text-lg transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              !processActive || !hasRoleAccess
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200': 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800 shadow-lg shadow-yellow-200/50 border-2 border-yellow-300'
            }`}
            style={{ minHeight: '64px' }}
          >
            <Icon name="FileUp" size={24} color="currentColor" strokeWidth={2.5} />
            Agregar Documento
          </button>
        )}

        <button
          onClick={() => processActive && hasRoleAccess && setConfirmDialog('complete')}
          disabled={!processActive || isExternalProcess || !hasRoleAccess}
          className={`w-full flex items-center justify-center gap-3 rounded-2xl py-4 md:py-5 font-heading font-semibold text-lg transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            !processActive || !hasRoleAccess || isExternalProcess
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200' :'bg-[var(--color-primary)] hover:bg-blue-800 text-white shadow-lg shadow-blue-900/30 border-2 border-[var(--color-primary)]'
          }`}
          style={{ minHeight: '64px' }}
        >
          <Icon name="CheckCircle" size={24} color="currentColor" strokeWidth={2.5} />
          Terminar Proceso
        </button>
        {/*
        <button
          onClick={() => setConfirmDialog('scrap')}
          className="w-full flex items-center justify-center gap-3 rounded-2xl py-4 md:py-5 font-heading font-semibold text-lg bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30 border-2 border-red-500 transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          style={{ minHeight: '64px' }}
        >
          <Icon name="AlertTriangle" size={24} color="currentColor" strokeWidth={2.5} />
          Reportar Scrap
        </button>
        */}
      </div>
      {/* Confirmation Dialogs */}
      {confirmDialog && (
        <div
          className="fixed inset-0 bg-black/60 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !saving && setConfirmDialog(null)}
        >
          <div
            className="bg-[var(--color-card)] w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e?.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className={`px-6 py-4 ${
              confirmDialog === 'start' ? 'bg-green-500' :
              confirmDialog === 'complete' ? 'bg-[var(--color-primary)]' : 'bg-red-500'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Icon
                    name={confirmDialog === 'start' ? 'Play' : confirmDialog === 'complete' ? 'CheckCircle' : 'AlertTriangle'}
                    size={22}
                    color="white"
                    strokeWidth={2.5}
                  />
                  <h3 className="font-heading font-semibold text-lg text-white">
                    {confirmDialog === 'start'
                      ? `Iniciar: ${currentProcess?.nombre || 'Proceso'}`
                      : confirmDialog === 'complete' ? 'Terminar Proceso' : 'Reportar Scrap'}
                  </h3>
                </div>
                <button
                  onClick={() => !saving && setConfirmDialog(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                  disabled={saving}
                >
                  <Icon name="X" size={16} color="white" strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Dialog Body */}
            <div className="px-6 py-5">
              {confirmDialog === 'start' && (
                <div>
                  <p className="font-body text-[var(--color-text-secondary)] mb-4">
                    ¿Confirma el inicio de <span className="font-medium text-[var(--color-text-primary)]">{currentProcess?.nombre}</span> para el lote <span className="font-data font-medium text-[var(--color-text-primary)]">{lot?.lote_id}</span>?
                  </p>
                  <div className="bg-[var(--color-muted)] rounded-xl p-4 mb-5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="font-caption text-xs text-[var(--color-text-secondary)]">Proceso</p>
                        <p className="font-body text-sm font-medium text-[var(--color-text-primary)]">{currentProcess?.nombre}</p>
                      </div>
                      <div>
                        <p className="font-caption text-xs text-[var(--color-text-secondary)]">Herramienta</p>
                        <p className="font-body text-sm font-medium text-[var(--color-text-primary)]">{lot?.herramienta}</p>
                      </div>
                      <div>
                        <p className="font-caption text-xs text-[var(--color-text-secondary)]">Piezas Máx.</p>
                        <p className="font-data text-sm font-medium text-[var(--color-primary)]">
                          {effectiveMax !== null ? effectiveMax : lot?.cantidad} pzas
                        </p>
                      </div>
                      <div>
                        <p className="font-caption text-xs text-[var(--color-text-secondary)]">Cliente</p>
                        <p className="font-body text-sm font-medium text-[var(--color-text-primary)]">{lot?.cliente}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" size="lg" onClick={() => setConfirmDialog(null)} className="flex-1" disabled={saving}>Cancelar</Button>
                    <button
                      onClick={handleStartConfirm}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white rounded-xl font-heading font-semibold text-base transition-colors"
                      style={{ minHeight: '48px' }}
                    >
                      {saving ? <Icon name="Loader" size={18} color="white" strokeWidth={2} className="animate-spin" /> : <Icon name="Play" size={18} color="white" strokeWidth={2.5} />}
                      {saving ? 'Guardando...' : 'Confirmar'}
                    </button>
                  </div>
                </div>
              )}

              {confirmDialog === 'complete' && (
                <div>
                  <p className="font-body text-[var(--color-text-secondary)] mb-1">
                    Registre las piezas producidas para el lote <span className="font-data font-medium text-[var(--color-text-primary)]">{lot?.lote_id}</span>:
                  </p>
                  {effectiveMax !== null && (
                    <div className="flex items-center gap-1.5 mb-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                      <Icon name="Info" size={13} color="#3b82f6" strokeWidth={2} />
                      <p className="font-caption text-xs text-blue-700">
                        Máximo permitido: <span className="font-semibold">{effectiveMax} piezas</span> (buenas + scrap)
                      </p>
                    </div>
                  )}
                  <div className="flex flex-col gap-3 mb-2">
                    <Input
                      label="Piezas Buenas"
                      type="number"
                      placeholder={`Máx: ${effectiveMax !== null ? effectiveMax : lot?.cantidad}`}
                      value={completionData?.piezasBuenas}
                      onChange={(e) => { setCompletionData(p => ({ ...p, piezasBuenas: e?.target?.value })); setCompletionError(''); }}
                      required
                      min="0"
                      max={effectiveMax !== null ? effectiveMax : lot?.cantidad}
                    />
                    <Input
                      label="Piezas Scrap"
                      type="number"
                      placeholder="0"
                      value={completionData?.piezasScrap}
                      onChange={(e) => { setCompletionData(p => ({ ...p, piezasScrap: e?.target?.value, causaScrapId: e?.target?.value === '0' || e?.target?.value === '' ? '' : p?.causaScrapId })); setCompletionError(''); }}
                      min="0"
                    />
                    {/* Selector de causa de scrap — visible solo cuando piezasScrap > 0 */}
                    {parseInt(completionData?.piezasScrap) > 0 && (
                      <div>
                        <label className="font-caption text-sm font-medium text-[var(--color-text-primary)] block mb-1.5">
                          Causa del Scrap <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={completionData?.causaScrapId}
                          onChange={(e) => { setCompletionData(p => ({ ...p, causaScrapId: e?.target?.value })); setCompletionError(''); }}
                          className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2.5 font-body text-sm text-[var(--color-text-primary)] bg-[var(--color-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                          style={{ minHeight: '44px' }}
                        >
                          <option value="">Seleccionar causa...</option>
                          {causasScrap?.map(c => (
                            <option key={c?.id} value={c?.id}>{c?.descripcion}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {(
                      currentProcess.id == 'bb0da77e-04c9-4cef-8ded-ebb2252385e4' ||
                      currentProcess.nombre == 'Entrega'
                    ) && (
                      <Input
                        label="Numero Documento"
                        type="text"
                        placeholder="Inserte Numero"
                        value={completionData?.numeroDocumento}
                        onChange={(e) => {
                          setCompletionData(p => ({ ...p, numeroDocumento: e?.target?.value }));
                          setCompletionError('');
                        }}
                      />
                    )}

                    {completionError && (
                      <p className="font-caption text-xs text-red-600 flex items-center gap-1">
                        <Icon name="AlertCircle" size={12} color="currentColor" strokeWidth={2} />
                        {completionError}
                      </p>
                    )}
                    {/* Live sum indicator */}
                    {(completionData?.piezasBuenas || completionData?.piezasScrap) && effectiveMax !== null && (
                      <div className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-caption ${
                        (parseInt(completionData?.piezasBuenas) || 0) + (parseInt(completionData?.piezasScrap) || 0) < effectiveMax
                          ? 'bg-amber-50 border border-amber-200 text-amber-700' :'bg-green-50 border border-green-200 text-green-700'
                      }`}>
                        <Icon name="Calculator" size={12} color="currentColor" strokeWidth={2} />
                        Suma: {(parseInt(completionData?.piezasBuenas) || 0) + (parseInt(completionData?.piezasScrap) || 0)} / {effectiveMax} pzas
                        {(parseInt(completionData?.piezasBuenas) || 0) + (parseInt(completionData?.piezasScrap) || 0) < effectiveMax && (
                          <span className="ml-1 text-amber-600">— quedarán piezas pendientes</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button variant="outline" size="lg" onClick={() => { setConfirmDialog(null); setCompletionError(''); }} className="flex-1" disabled={saving}>Cancelar</Button>
                    <button
                      onClick={handleCompleteConfirm}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 bg-[var(--color-primary)] hover:bg-blue-800 disabled:opacity-60 text-white rounded-xl font-heading font-semibold text-base transition-colors"
                      style={{ minHeight: '48px' }}
                    >
                      {saving ? <Icon name="Loader" size={18} color="white" strokeWidth={2} className="animate-spin" /> : <Icon name="CheckCircle" size={18} color="white" strokeWidth={2.5} />}
                      {saving ? 'Guardando...' : 'Terminar'}
                    </button>
                  </div>
                </div>
              )}

              {confirmDialog === 'scrap' && (
                <div>
                  <p className="font-body text-[var(--color-text-secondary)] mb-4">
                    Registre el scrap para el lote <span className="font-data font-medium text-[var(--color-text-primary)]">{lot?.id || 'sin lote'}</span>:
                  </p>
                  <div className="flex flex-col gap-3 mb-2">
                    <Input
                      label="Cantidad de Scrap"
                      type="number"
                      placeholder="Número de piezas"
                      value={scrapData?.piezasScrap}
                      onChange={(e) => { setScrapData(p => ({ ...p, piezasScrap: e?.target?.value })); setScrapError(''); }}
                      required
                      min="1"
                    />
                    <div>
                      <label className="font-caption text-sm font-medium text-[var(--color-text-primary)] block mb-1.5">
                        Razón de Scrap <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={scrapData?.razon}
                        onChange={(e) => { setScrapData(p => ({ ...p, razon: e?.target?.value })); setScrapError(''); }}
                        className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2.5 font-body text-sm text-[var(--color-text-primary)] bg-[var(--color-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                        style={{ minHeight: '44px' }}
                      >
                        <option value="">Seleccionar razón...</option>
                        {SCRAP_REASONS?.map(r => (
                          <option key={r?.value} value={r?.value}>{r?.label}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Comentarios (opcional)"
                      type="text"
                      placeholder="Observaciones adicionales..."
                      value={scrapData?.comentarios}
                      onChange={(e) => setScrapData(p => ({ ...p, comentarios: e?.target?.value }))}
                    />
                    {scrapError && (
                      <p className="font-caption text-xs text-red-600 flex items-center gap-1">
                        <Icon name="AlertCircle" size={12} color="currentColor" strokeWidth={2} />
                        {scrapError}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button variant="outline" size="lg" onClick={() => { setConfirmDialog(null); setScrapError(''); }} className="flex-1" disabled={saving}>Cancelar</Button>
                    <button
                      onClick={handleScrapConfirm}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white rounded-xl font-heading font-semibold text-base transition-colors"
                      style={{ minHeight: '48px' }}
                    >
                      {saving ? <Icon name="Loader" size={18} color="white" strokeWidth={2} className="animate-spin" /> : <Icon name="AlertTriangle" size={18} color="white" strokeWidth={2.5} />}
                      {saving ? 'Guardando...' : 'Reportar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Document Upload Modal */}
      {showDocModal && (
        <div className="fixed inset-0 bg-black/60 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => !uploadingDoc && setShowDocModal(false)}>
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden" onClick={e => e?.stopPropagation()}>
            {/* Header */}
            <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icon name="FileUp" size={22} color="white" strokeWidth={2.5} />
                <h3 className="font-heading font-semibold text-lg text-white">Agregar Documento</h3>
              </div>
              <button
                onClick={() => !uploadingDoc && setShowDocModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                disabled={uploadingDoc}
              >
                <Icon name="X" size={16} color="white" strokeWidth={2.5} />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5">
              <p className="font-body text-sm text-gray-500 mb-4">
                Proceso: <span className="font-medium text-gray-800">{currentProcess?.nombre}</span> — Lote: <span className="font-data font-medium text-indigo-700">{lot?.lote_id}</span>
              </p>

              <input
                ref={docFileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf"
                onChange={handleDocFileSelect}
                className="hidden"
              />

              {docUploadError && (
                <p className="text-red-500 text-sm mb-3 flex items-center gap-1">
                  <Icon name="AlertCircle" size={13} color="currentColor" strokeWidth={2} />
                  {docUploadError}
                </p>
              )}

              {uploadingDoc && (
                <div className="flex items-center gap-2 text-indigo-600 text-sm mb-3">
                  <Icon name="Loader" size={14} color="currentColor" strokeWidth={2} className="animate-spin" />
                  Subiendo...
                </div>
              )}

              {docs?.length === 0 ? (
                <div
                  className="border-2 border-dashed border-indigo-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                  onClick={() => !uploadingDoc && docFileInputRef?.current?.click()}
                >
                  <Icon name="Upload" size={32} color="#6366f1" strokeWidth={1.5} className="mx-auto mb-2" />
                  <p className="text-sm text-gray-600 font-medium">Haz clic para subir archivos</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG — Máx. 20MB</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {docs?.map(doc => (
                    <div key={doc?.id} className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200">
                      {doc?.isImage && doc?.src ? (
                        <img src={doc?.src} alt={doc?.name} className="w-10 h-10 object-cover rounded" />
                      ) : (
                        <div className="w-10 h-10 bg-indigo-100 rounded flex items-center justify-center flex-shrink-0">
                          <Icon name="FileText" size={20} color="#6366f1" strokeWidth={1.5} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{doc?.name}</p>
                        {doc?.uploaded ? (
                          <p className="text-xs text-green-600 flex items-center gap-1">
                            <Icon name="CheckCircle2" size={11} color="currentColor" strokeWidth={2} />
                            Subido
                          </p>
                        ) : (
                          <p className="text-xs text-gray-400">Subiendo...</p>
                        )}
                      </div>
                      <button
                        onClick={() => removeDoc(doc)}
                        className="p-1.5 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
                        disabled={uploadingDoc}
                      >
                        <Icon name="Trash2" size={14} color="currentColor" strokeWidth={2} />
                      </button>
                    </div>
                  ))}
                  {/* Add more button */}
                  <button
                    onClick={() => !uploadingDoc && docFileInputRef?.current?.click()}
                    disabled={uploadingDoc}
                    className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-indigo-300 rounded-lg py-2.5 text-sm text-indigo-600 hover:bg-indigo-50 transition-colors disabled:opacity-50"
                  >
                    <Icon name="Plus" size={16} color="currentColor" strokeWidth={2} />
                    Agregar más archivos
                  </button>
                </div>
              )}

              <div className="flex gap-3 mt-5">
                <button
                  onClick={() => !uploadingDoc && setShowDocModal(false)}
                  disabled={uploadingDoc}
                  className="flex-1 flex items-center justify-center gap-2 border border-gray-300 rounded-xl font-heading font-semibold text-base text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  style={{ minHeight: '48px' }}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Photos Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 bg-black/60 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4">

          {/* ❗ MODAL CONTAINER (ESTO TE FALTABA) */}
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">

            {/* HEADER */}
            <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icon name="FileUp" size={22} color="white" strokeWidth={2.5} />
                <h3 className="font-heading font-semibold text-lg text-white">
                  Agregar Fotos
                </h3>
              </div>

              <button
                onClick={() => setShowPhotoModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
              >
                <Icon name="X" size={16} color="white" />
              </button>
            </div>

            {/* BODY */}
            <div className="px-6 py-5">

              <p className="font-body text-sm text-gray-500 mb-4">
                Proceso:{" "}
                <span className="font-medium text-gray-800">
                  {currentProcess?.nombre}
                </span>{" "}
                — Lote:{" "}
                <span className="font-data font-medium text-indigo-700">
                  {lot?.lote_id}
                </span>
              </p>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {uploading && (
                <p className="text-sm text-indigo-600">Subiendo...</p>
              )}

              {uploadError && (
                <p className="text-red-500 text-sm">{uploadError}</p>
              )}

              {/* EMPTY STATE */}
              {photos?.length === 0 ? (
                <div
                  className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition"
                  onClick={() => !uploading && fileInputRef?.current?.click()}
                >
                  <p className="text-sm text-gray-600">
                    Haz clic para agregar fotografías
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    JPG, PNG — Máx. 10MB
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 mt-4">

                  {photos?.map((photo) => (
                    <div key={photo?.id} className="relative group">
                      <img
                        src={photo?.src}
                        className="w-full h-24 object-cover rounded"
                      />

                      {photo?.uploaded && (
                        <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1 rounded">
                          ✓
                        </div>
                      )}

                      <button
                        onClick={() => removePhoto(photo)}
                        className="absolute top-1 right-1 bg-black/60 text-white rounded-full px-1 opacity-0 group-hover:opacity-100"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {/* ADD BUTTON */}
                  <div
                    className="border-2 border-dashed rounded flex items-center justify-center cursor-pointer hover:bg-gray-100"
                    onClick={() => !uploading && fileInputRef?.current?.click()}
                  >
                    +
                  </div>

                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </>
  );
}