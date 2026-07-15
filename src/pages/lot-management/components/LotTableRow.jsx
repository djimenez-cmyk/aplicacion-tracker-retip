import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { StatusBadge, PriorityBadge } from './StatusBadge';
import ProcessRouteSteps from './ProcessRouteSteps';
import { supabase } from 'lib/supabase';
import { useAuth } from 'contexts/AuthContext'; 

export default function LotTableRow({ lot, selected, onSelect, onExpand, expanded, onViewDetail, onViewMedia }) {
  //console.log(lot);
  const [procesSteps, setProcesSteps] = useState([]);
  const [loadingSteps, setLoadingSteps] = useState(false);
  const [totalScrap, setTotalScrap] = useState([]);
  const [selectedStep, setSelectedStep] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [nuevoValor, setNuevoValor] = useState(0);
  const [nuevoScrap, setNuevoScrap] = useState(0);
  const [registros, setRegistros] = useState([]);
  const [toast, setToast] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const { user } = useAuth();
  const { userProfile } = useAuth();

  const fetchTotalScrap = async (lineaPedidoId) => {
    if (!lineaPedidoId) return 0;

    try {
      const { data, error } = await supabase?.from('operador_registros')?.select('piezas_scrap')?.eq('linea_pedido_id', lineaPedidoId)?.eq('accion', 'termino');

      if (error || !data) return 0;

      const totalScrap = data?.reduce((acc, row) => {
        return acc + (row?.piezas_scrap || 0);
      }, 0);

      return totalScrap;
    } catch {
      return 0;
    }
  };

  const handleChange = (index, field, value) => {
    setRegistros(prev => {
      const copy = [...prev];
      copy[index][field] = Number(value);
      return copy;
    });
  };

  const fetchRegistros = async (step) => {
    if (!step) return;
    const { data, error } = await supabase?.from('operador_registros')?.select(`
        id,
        piezas_buenas,
        piezas_scrap,
        created_at,
        cat_usuarios(id,nombre,administrador)
      `)?.eq('linea_pedido_id', lot?.id)?.eq('proceso_id', step?.proceso_id)?.eq('accion', 'termino')?.order('created_at', { ascending: false });

    if (!error) setRegistros(data);
  };

  const fetchPhotosAndDocs = async (step) => {
    if (!step || !lot?.id) return;
    setLoadingMedia(true);
    try {
      const [photosResult, docsResult] = await Promise.all([
        supabase?.from('evidencias_procesos')?.select('id, url, storage_path, created_at')?.eq('linea_pedido_id', lot?.id)?.eq('proceso_id', step?.proceso_id)?.order('created_at', { ascending: false }),
        supabase?.from('documentos_procesos')?.select('id, url, storage_path, nombre, created_at')?.eq('linea_pedido_id', lot?.id)?.eq('proceso_id', step?.proceso_id)?.order('created_at', { ascending: false }),
      ]);

      // For photos: regenerate signed URLs from storage_path since stored URLs may be expired
      const photoItems = [];
      for (const item of photosResult?.data || []) {
        let src = item?.url;
        if (item?.storage_path) {
          const { data: signed } = await supabase?.storage?.from('evidencia_procesos')?.createSignedUrl(item?.storage_path, 3600);
          if (signed?.signedUrl) src = signed?.signedUrl;
        }
        photoItems?.push({ id: item?.id, src, created_at: item?.created_at });
      }

      // For docs: regenerate signed URLs from storage_path
      const docItems = [];
      for (const item of docsResult?.data || []) {
        let src = item?.url;
        if (item?.storage_path) {
          const { data: signed } = await supabase?.storage?.from('documentos_procesos')?.createSignedUrl(item?.storage_path, 3600);
          if (signed?.signedUrl) src = signed?.signedUrl;
        }
        const isImage = item?.nombre?.match(/\.(jpeg|jpg|png|gif|webp)$/i);
        docItems?.push({ id: item?.id, src, nombre: item?.nombre, isImage, created_at: item?.created_at });
      }

      setPhotos(photoItems);
      setDocs(docItems);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMedia(false);
    }
  };

  const fetchStepsAndData = async () => {
    if (!lot?.herramienta_id) return;

    setLoadingSteps(true);

    const [hpResult, regResult] = await Promise.all([
      supabase?.from('herramienta_procesos')?.select('id, orden, proceso_id, cat_procesos(id, nombre)')?.eq('herramienta_id', lot?.herramienta_id)?.order('orden', { ascending: true }),

      supabase?.from('operador_registros')?.select('proceso_id, accion, piezas_buenas, piezas_scrap, user_id, cat_usuarios(nombre), created_at')?.eq('linea_pedido_id', lot?.id)?.order('created_at', { ascending: true }),
    ]);

    const { data: hpData } = hpResult;
    const { data: regData } = regResult;

    const regMap = {};

    regData?.forEach(r => {
      if (!regMap?.[r?.proceso_id]) {
        regMap[r.proceso_id] = {
          hasInicio: false,
          hasTermino: false,
          lastAccion: null,
          lastDate: null,
          piezasBuenas: 0,
          piezasScrap: 0,
          operarioNombre: null,
        };
      }

      if (!regMap?.[r?.proceso_id]?.lastDate || new Date(r.created_at) > new Date(regMap[r.proceso_id].lastDate)) {
        regMap[r.proceso_id].lastDate = r?.created_at;
        regMap[r.proceso_id].lastAccion = r?.accion;
      }

      if (r?.accion === 'inicio') regMap[r.proceso_id].hasInicio = true;

      if (r?.accion === 'termino') {
        regMap[r.proceso_id].hasTermino = true;
        regMap[r.proceso_id].piezasBuenas += r?.piezas_buenas || 0;
        regMap[r.proceso_id].piezasScrap += r?.piezas_scrap || 0;
        regMap[r.proceso_id].operarioNombre = r?.cat_usuarios?.nombre || null;
      }
    });

    let expectedPieces = lot?.cantidad || 0;

    const steps = hpData?.map((hp, idx) => {
      const reg = regMap?.[hp?.proceso_id];
      const totalRegistered = (reg?.piezasBuenas || 0) + (reg?.piezasScrap || 0);

      let status = 'pendiente';

      if (reg?.lastAccion === 'inicio') status = 'en_progreso';
      else if (reg?.lastAccion === 'termino') {
        status = totalRegistered < expectedPieces ? 'abierto' : 'completado';
      }

      if (reg?.hasTermino && totalRegistered >= expectedPieces) {
        expectedPieces = reg?.piezasBuenas || 0;
      }

      return {
        id: hp?.id,
        label: hp?.cat_procesos?.nombre,
        proceso_id: hp?.proceso_id,
        status,
        piezasBuenas: reg?.piezasBuenas || 0,
        operarioNombre: reg?.operarioNombre || null,
      };
    });
    //Revisamos de atras hacia adelante el ultimo paso que no esta pendiente
    const lastWorked = [...steps].reverse().find(step => step.status !== 'pendiente');
    const stepsWithFlag = steps.map(step => ({
      ...step,
      isLastWorked: step.proceso_id === lastWorked?.proceso_id
    }));
    setProcesSteps(stepsWithFlag);

    const scrap = await fetchTotalScrap(lot?.id);
    setTotalScrap(scrap);

    setLoadingSteps(false);
  };

  useEffect(() => {
    if (expanded) {
      fetchStepsAndData();
    }
  }, [expanded, lot?.id]);

  useEffect(() => {
    const loadScrap = async () => {
      const scrap = await fetchTotalScrap(lot?.id);
      setTotalScrap(scrap);
    };

    if (lot?.id) loadScrap();
  }, [lot?.id]);

  const handleStepClick = async (step) => {
    if (step?.status === 'completado' || step?.status === 'abierto') {
      setSelectedStep(step);
      setShowModal(true);
      setPhotos([]);
      setDocs([]);

      await Promise.all([
        fetchRegistros(step),
        fetchPhotosAndDocs(step),
      ]);
    }
  };

  const handleUpdate = async (registro) => {
    const total = getTotalProceso();
    if (total > lot?.cantidad) {
      setToast('Error: excede la cantidad del lote');
      return;
    }
    try {
      const { error } = await supabase?.from('operador_registros')?.update({
          piezas_buenas: registro?.piezas_buenas,
          piezas_scrap: registro?.piezas_scrap,
        })?.eq('id', registro?.id);

      if (error) {
        setToast('Error al actualizar');
        return;
      }

      setToast('Registro actualizado correctamente');

      await fetchRegistros(selectedStep);
      await fetchStepsAndData();

      setTimeout(() => setToast(null), 3000);

    } catch (e) {
      console.error(e);
      setToast('Error inesperado');
    }
  };

  const getTotalProceso = () => {
    return registros?.reduce((acc, r) => {
      return acc + (r?.piezas_buenas || 0) + (r?.piezas_scrap || 0);
    }, 0);
  };

  return (
    <>
      <tr
        className={`border-b border-[var(--color-border)] transition-colors hover:bg-[var(--color-muted)] cursor-pointer ${selected ? 'bg-blue-50' : 'bg-[var(--color-card)]'}`}
      >
        <td className="px-3 py-3 w-10">
          <input
            type="checkbox"
            checked={selected}
            onChange={e => { e?.stopPropagation(); onSelect(lot?.id); }}
            className="w-4 h-4 rounded border-[var(--color-border)] accent-[var(--color-primary)] cursor-pointer"
            aria-label={`Seleccionar lote ${lot?.idLote}`}
          />
        </td>
        <td className="px-3 py-3 whitespace-nowrap">
          <span className="font-data text-xs text-[var(--color-muted-foreground)]">{lot?.idProceso}</span>
        </td>
        <td className="px-3 py-3 whitespace-nowrap">
          <span className="text-sm font-medium text-[var(--color-primary)] whitespace-nowrap">{lot?.idLote}</span>
        </td>
        <td className="px-3 py-3">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-[var(--color-foreground)] whitespace-nowrap">{lot?.numeroParte}</span>
          </div>
        </td>

        <td className="px-3 py-3 max-w-[200px]">
          <div className="text-sm line-clamp-2 break-words">
            {lot?.herramienta_descripcion || "Sin Descripcion"}
          </div>
        </td>

        <td className="px-3 py-3 max-w-[200px]">
          <div className="text-sm line-clamp-2 break-words">
            {lot?.herramienta_descripcion_tc || "Sin Descripcion"}
          </div>
        </td>

        <td className="px-3 py-3 whitespace-nowrap text-sm text-[var(--color-foreground)] text-center">{lot?.cantidad}</td>
        <td className="px-3 py-3 whitespace-nowrap text-sm text-[var(--color-foreground)] text-center">{totalScrap}</td>
        
        <td className="px-3 py-3 whitespace-nowrap">
          <StatusBadge status={lot?.estado} />
        </td>
        <td className="px-3 py-3 whitespace-nowrap">
          <PriorityBadge priority={lot?.prioridad} />
        </td>
        <td className="px-3 py-3 whitespace-nowrap text-xs text-[var(--color-muted-foreground)] font-data">{lot?.fechaCreacion}</td>
        
        {/* --- COLUMNA INYECTADA PARA LANZAR EL VISOR DE ARCHIVOS DIRECTO --- */}
        <td className="px-3 py-3 whitespace-nowrap">
          <button
            onClick={(e) => {
              e.stopPropagation(); // Evita conflictos con la selección o expansión de la fila
              onViewMedia({
                loteId: lot?.idLote,
                documentoId: lot?.documentoClienteId,
                cliente: lot?.cliente || '—',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white rounded-lg font-caption text-xs font-medium transition-all duration-200"
            title="Ver fotos y documentos del lote"
          >
            <Icon name="FolderOpen" size={13} color="currentColor" strokeWidth={2} />
            Ver archivos
          </button>
        </td>
        {/* ------------------------------------------------------------- */}

        <td className="px-3 py-3 w-10">
          <button
            onClick={(e) => { e.stopPropagation(); onExpand(lot?.id); }}
            className="flex items-center justify-center w-8 h-8 rounded hover:bg-[var(--color-muted)] transition-colors focus:outline-none"
            aria-label={expanded ? 'Colapsar detalles' : 'Expandir detalles'}
          >
            <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size={16} color="var(--color-muted-foreground)" />
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-slate-50 border-b border-[var(--color-border)]">
          <td colSpan={12} className="px-6 py-4"> {/* colSpan subió de 10 a 12 para cubrir la nueva columna */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide">Cliente</span>
                  <p className="font-medium text-[var(--color-foreground)]">{lot?.cliente}</p>
                </div>
                <div>
                  <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide">ODC</span>
                  <p className="font-medium text-[var(--color-foreground)]">{lot?.odc}</p>
                </div>
                <div>
                  <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide">Fecha Compromiso</span>
                  <p className="font-medium text-[var(--color-foreground)]">{lot?.fechaCompromiso}</p>
                </div>
              </div>
              <div>
                <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide block mb-2">Ruta de Proceso</span>
                {loadingSteps ? (
                  <div className="flex items-center gap-2 text-sm text-[var(--color-muted-foreground)]">
                    <Icon name="Loader2" size={14} color="currentColor" className="animate-spin" />
                    <span>Cargando procesos...</span>
                  </div>
                ) : (
                  <ProcessRouteSteps 
                    steps={procesSteps} 
                    onStepClick={(step) => handleStepClick(step)}
                  />
                )}
              </div>
              {lot?.observaciones && (
                <div>
                  <span className="text-xs font-caption text-[var(--color-muted-foreground)] uppercase tracking-wide">Observaciones</span>
                  <p className="text-sm text-[var(--color-foreground)] mt-0.5">{lot?.observaciones}</p>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
      {/*Seccion para modificar info de proceso*/}
      {showModal && selectedStep && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-[700px] max-h-[85vh] overflow-auto p-4">

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">
                Editar proceso: {selectedStep?.label}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <Icon name="X" />
              </button>
            </div>

            <div className="space-y-3">
              {getTotalProceso() > lot?.cantidad && (
                <div className="bg-red-100 text-red-700 text-sm p-2 rounded">
                  ⚠️ La suma de piezas supera la cantidad inicial del lote ({lot?.cantidad})
                </div>
              )}
              {registros?.map((r, idx) => {
                const isOwner = user?.id === r?.cat_usuarios?.id;
                const isLastProcess = selectedStep.isLastWorked;
                const isAdmin = userProfile?.administrador;
                const total = getTotalProceso();
                const exceeds = total > lot?.cantidad;
                return (
                  <div key={r?.id} className="grid grid-cols-5 gap-2 items-center border p-2 rounded">
                    <div className="text-xs">
                      {new Date(r.created_at)?.toLocaleString()}
                    </div>
                    <div className="text-xs">
                      {r?.cat_usuarios?.nombre}
                    </div>
                    <input
                      type="number"
                      value={r?.piezas_buenas}
                      disabled={(!isOwner || !isLastProcess) && !isAdmin}
                      onChange={(e) => handleChange(idx, 'piezas_buenas', e?.target?.value)}
                      className={`border p-1 rounded ${(!isOwner || !isLastProcess) && !isAdmin ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                    />
                    <input
                      type="number"
                      value={r?.piezas_scrap}
                      disabled={(!isOwner || !isLastProcess) && !isAdmin}
                      onChange={(e) => handleChange(idx, 'piezas_scrap', e?.target?.value)}
                      className={`border p-1 rounded ${(!isOwner || !isLastProcess) && !isAdmin ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                    />
                    <button
                      onClick={() => handleUpdate(r)}
                      disabled={((!isOwner || !isLastProcess) && !isAdmin) || exceeds}
                      className={`text-xs px-2 py-1 rounded ${
                        (isOwner && isLastProcess) || isAdmin ? 'bg-blue-600 text-white' : 'bg-gray-400 text-white cursor-not-allowed'
                      }`}
                    >
                      Guardar
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Photos Section */}
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-2">
                <Icon name="Image" size={16} color="#6366f1" />
                <span className="text-sm font-semibold text-gray-700">Fotos del proceso</span>
              </div>
              {loadingMedia ? (
                <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                  <Icon name="Loader2" size={14} color="currentColor" className="animate-spin" />
                  <span>Cargando...</span>
                </div>
              ) : photos?.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Sin fotos registradas para este proceso.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {photos?.map((photo) => (
                    <button
                      key={photo?.id}
                      onClick={() => setLightboxSrc(photo?.src)}
                      className="w-20 h-20 rounded border border-gray-200 overflow-hidden hover:opacity-80 transition-opacity focus:outline-none"
                      title="Ver foto"
                    >
                      <img
                        src={photo?.src}
                        alt="Evidencia del proceso"
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = '/assets/images/no_image.png'; }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Documents Section */}
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon name="FileText" size={16} color="#6366f1" />
                <span className="text-sm font-semibold text-gray-700">Documentos del proceso</span>
              </div>
              {loadingMedia ? (
                <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                  <Icon name="Loader2" size={14} color="currentColor" className="animate-spin" />
                  <span>Cargando...</span>
                </div>
              ) : docs?.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Sin documentos registrados para este proceso.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {docs?.map((doc) => (
                    <div key={doc?.id} className="flex items-center gap-2 border border-gray-200 rounded p-2">
                      {doc?.isImage ? (
                        <button
                          onClick={() => setLightboxSrc(doc?.src)}
                          className="w-10 h-10 rounded border border-gray-200 overflow-hidden hover:opacity-80 transition-opacity flex-shrink-0"
                          title="Ver imagen"
                        >
                          <img
                            src={doc?.src}
                            alt={doc?.nombre}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.src = '/assets/images/no_image.png'; }}
                          />
                        </button>
                      ) : (
                        <div className="w-10 h-10 rounded bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0">
                          <Icon name="FileText" size={18} color="#ef4444" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-700 truncate">{doc?.nombre}</p>
                        <p className="text-xs text-gray-400">{new Date(doc.created_at)?.toLocaleString()}</p>
                      </div>
                      <a
                        href={doc?.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline flex-shrink-0"
                      >
                        <Icon name="ExternalLink" size={12} color="currentColor" />
                        Abrir
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}
      {/* Lightbox for photo preview */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60]"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            onClick={() => setLightboxSrc(null)}
          >
            <Icon name="X" size={18} color="white" />
          </button>
          <img
            src={lightboxSrc}
            alt="Vista previa"
            className="max-w-[90vw] max-h-[85vh] rounded-lg object-contain"
            onClick={(e) => e?.stopPropagation()}
          />
        </div>
      )}
      {/*toast de guardado*/}
      {toast && (
        <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 py-2 rounded shadow-lg text-sm">
          {toast}
        </div>
      )}
    </>
  );
}