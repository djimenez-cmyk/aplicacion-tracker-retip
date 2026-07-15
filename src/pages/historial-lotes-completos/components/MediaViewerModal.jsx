import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { supabase } from 'lib/supabase';

const PHOTOS_BUCKET = 'evidencia_procesos';
const DOCS_BUCKET = 'documentos_procesos';
const EVIDENCIAS_BUCKET = 'evidencias-recepcion';

export default function MediaViewerModal({ lote, onClose }) {
  const [activeTab, setActiveTab] = useState('docCliente');
  const [photos, setPhotos] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [docCliente, setDocCliente] = useState(null);
  const [evidenciasCliente, setEvidenciasCliente] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!lote) return;
    fetchAll();
  }, [lote]);

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchPhotos(), fetchDocuments(), fetchDocumentoCliente()]);
    } catch (err) {
      setError('Error al cargar archivos: ' + err?.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPhotos = async () => {
    if (!lote?.loteId) return;
    const folder = `lote-${lote?.loteId}`;
    const { data, error } = await supabase?.storage?.from(PHOTOS_BUCKET)?.list(folder, { limit: 100 });
    if (error) { console.error('Error listando fotos:', error); return; }
    const signed = await Promise.all(
      (data || [])?.map(async (file) => {
        const path = `${folder}/${file?.name}`;
        const { data: urlData } = await supabase?.storage?.from(PHOTOS_BUCKET)?.createSignedUrl(path, 3600);
        return { name: file?.name, path, signedUrl: urlData?.signedUrl, size: file?.metadata?.size };
      })
    );
    setPhotos(signed?.filter(f => f?.signedUrl));
  };

  const fetchDocuments = async () => {
    if (!lote?.loteId) return;
    const folder = `lote-${lote?.loteId}`;
    const { data, error } = await supabase?.storage?.from(DOCS_BUCKET)?.list(folder, { limit: 100 });
    if (error) { console.error('Error listando documentos:', error); return; }
    const signed = await Promise.all(
      (data || [])?.map(async (file) => {
        const path = `${folder}/${file?.name}`;
        const { data: urlData } = await supabase?.storage?.from(DOCS_BUCKET)?.createSignedUrl(path, 3600);
        const isPdf = file?.name?.toLowerCase()?.endsWith('.pdf');
        return { name: file?.name, path, signedUrl: urlData?.signedUrl, isPdf, size: file?.metadata?.size };
      })
    );
    setDocuments(signed?.filter(f => f?.signedUrl));
  };

  const fetchDocumentoCliente = async () => {
    if (!lote?.documentoId) return;
    try {
      // Fetch document metadata
      const { data: docData } = await supabase
        ?.from('documentos_cliente')
        ?.select('id, documento_id, fecha_recepcion, fecha_compromiso, observaciones, estado')
        ?.eq('id', lote?.documentoId)
        ?.single();
      setDocCliente(docData || null);

      // Fetch evidencias attached to this document
      const { data: evData } = await supabase
        ?.from('evidencias_recepcion')
        ?.select('id, storage_path, nombre_archivo, tamanio_kb, created_at')
        ?.eq('documento_id', lote?.documentoId)
        ?.order('created_at', { ascending: true });

      if (evData && evData?.length > 0) {
        const withUrls = await Promise.all(
          evData?.map(async (ev) => {
            const { data: signedData } = await supabase?.storage
              ?.from(EVIDENCIAS_BUCKET)
              ?.createSignedUrl(ev?.storage_path, 3600);
            const isPdf = ev?.nombre_archivo?.toLowerCase()?.endsWith('.pdf');
            const isImage = /\.(jpeg|jpg|png|gif|webp)$/i?.test(ev?.nombre_archivo || '');
            return { ...ev, signedUrl: signedData?.signedUrl || null, isPdf, isImage };
          })
        );
        setEvidenciasCliente(withUrls?.filter(f => f?.signedUrl));
      } else {
        setEvidenciasCliente([]);
      }
    } catch (err) {
      console.error('Error fetching documento cliente:', err);
      setEvidenciasCliente([]);
    }
  };

  const handleDownload = async (file, bucket) => {
    try {
      const { data, error } = await supabase?.storage?.from(bucket)?.download(file?.path);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = file?.name;
      a?.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error descargando archivo:', err);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024)?.toFixed(1) + ' KB';
    return (bytes / (1024 * 1024))?.toFixed(1) + ' MB';
  };

  const formatKb = (kb) => {
    if (!kb) return '';
    if (kb < 1024) return kb + ' KB';
    return (kb / 1024)?.toFixed(1) + ' MB';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr)?.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const ESTADO_COLORS = {
    pendiente: 'bg-amber-100 text-amber-700',
    recibido: 'bg-blue-100 text-blue-700',
    completado: 'bg-emerald-100 text-emerald-700',
    cancelado: 'bg-red-100 text-red-700',
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-2xl w-full max-w-3xl flex flex-col"
        style={{ maxHeight: 'calc(100vh - 32px)' }}
        onClick={e => e?.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--color-border)] flex-shrink-0">
          <div className="min-w-0 flex-1 pr-3">
            <h2 className="font-heading font-semibold text-sm sm:text-base text-[var(--color-text-primary)] truncate">
              Archivos del Lote
            </h2>
            <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5 truncate">
              {lote?.loteId} — {lote?.cliente}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-muted)] transition-all"
            aria-label="Cerrar"
          >
            <Icon name="X" size={18} color="currentColor" strokeWidth={2} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--color-border)] flex-shrink-0 px-2 sm:px-6 overflow-x-auto">
          {[
            { key: 'docCliente', label: 'Doc. Cliente', icon: 'FileCheck', count: evidenciasCliente?.length },
            { key: 'fotos', label: 'Fotos', icon: 'Image', count: photos?.length },
            { key: 'documentos', label: 'Documentos', icon: 'FileText', count: documents?.length },
          ]?.map(tab => (
            <button
              key={tab?.key}
              onClick={() => setActiveTab(tab?.key)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-3 font-caption text-xs sm:text-sm border-b-2 transition-all whitespace-nowrap ${
                activeTab === tab?.key
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon name={tab?.icon} size={14} color="currentColor" strokeWidth={2} />
              {tab?.label}
              {tab?.count > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-[var(--color-primary)] text-white rounded-full text-xs leading-none">
                  {tab?.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Icon name="Loader" size={28} color="var(--color-primary)" strokeWidth={2} className="animate-spin" />
              <p className="font-caption text-sm text-[var(--color-text-secondary)]">Cargando archivos...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Icon name="AlertCircle" size={28} color="var(--color-error)" strokeWidth={2} />
              <p className="font-caption text-sm text-[var(--color-error)]">{error}</p>
            </div>
          ) : activeTab === 'docCliente' ? (
            <div className="flex flex-col gap-4">
              {/* Document metadata card */}
              {docCliente ? (
                <div className="bg-[var(--color-muted)] border border-[var(--color-border)] rounded-lg p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Icon name="FileCheck" size={18} color="var(--color-primary)" strokeWidth={2} />
                      <span className="font-heading font-semibold text-sm text-[var(--color-text-primary)]">
                        ODC: {docCliente?.documento_id || '—'}
                      </span>
                    </div>
                    {docCliente?.estado && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-caption font-medium ${ESTADO_COLORS?.[docCliente?.estado] || 'bg-gray-100 text-gray-700'}`}>
                        {docCliente?.estado}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-caption text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Fecha Recepción</p>
                      <p className="font-medium text-[var(--color-text-primary)]">{formatDate(docCliente?.fecha_recepcion)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-caption text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Fecha Compromiso</p>
                      <p className="font-medium text-[var(--color-text-primary)]">{formatDate(docCliente?.fecha_compromiso)}</p>
                    </div>
                  </div>
                  {docCliente?.observaciones && (
                    <div>
                      <p className="text-xs font-caption text-[var(--color-text-secondary)] uppercase tracking-wide mb-0.5">Observaciones</p>
                      <p className="text-sm text-[var(--color-text-primary)]">{docCliente?.observaciones}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-2">
                  <Icon name="FileX" size={32} color="var(--color-text-secondary)" strokeWidth={1.5} />
                  <p className="font-caption text-sm text-[var(--color-text-secondary)]">No se encontró documento del cliente</p>
                </div>
              )}

              {/* Evidencias adjuntas */}
              <div>
                <p className="text-xs font-caption font-semibold text-[var(--color-text-secondary)] uppercase tracking-wide mb-3">
                  Archivos adjuntos ({evidenciasCliente?.length})
                </p>
                {evidenciasCliente?.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3">
                    <Icon name="FolderOpen" size={36} color="var(--color-text-secondary)" strokeWidth={1.5} />
                    <p className="font-caption text-sm text-[var(--color-text-secondary)]">No hay archivos adjuntos para este documento</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {evidenciasCliente?.map((ev) => (
                      <div
                        key={ev?.id}
                        className="flex items-center gap-3 px-3 sm:px-4 py-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] hover:border-[var(--color-primary)] transition-all"
                      >
                        <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] flex-shrink-0">
                          {ev?.isImage ? (
                            <button
                              onClick={() => setLightboxSrc(ev?.signedUrl)}
                              className="w-full h-full rounded-lg overflow-hidden"
                              title="Ver imagen"
                            >
                              <img
                                src={ev?.signedUrl}
                                alt={ev?.nombre_archivo}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.src = '/assets/images/no_image.png'; }}
                              />
                            </button>
                          ) : (
                            <Icon
                              name={ev?.isPdf ? 'FileText' : 'File'}
                              size={18}
                              color={ev?.isPdf ? 'var(--color-error)' : 'var(--color-primary)'}
                              strokeWidth={2}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-caption text-xs sm:text-sm text-[var(--color-text-primary)] truncate">{ev?.nombre_archivo}</p>
                          {ev?.tamanio_kb && (
                            <p className="font-caption text-xs text-[var(--color-text-secondary)]">{formatKb(ev?.tamanio_kb)}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {ev?.isImage && (
                            <button
                              onClick={() => setLightboxSrc(ev?.signedUrl)}
                              className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] transition-all"
                              title="Ver imagen"
                            >
                              <Icon name="Eye" size={15} color="currentColor" strokeWidth={2} />
                            </button>
                          )}
                          <a
                            href={ev?.signedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] transition-all"
                            title="Ver archivo"
                          >
                            <Icon name="ExternalLink" size={15} color="currentColor" strokeWidth={2} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'fotos' ? (
            photos?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Icon name="ImageOff" size={36} color="var(--color-text-secondary)" strokeWidth={1.5} />
                <p className="font-caption text-sm text-[var(--color-text-secondary)]">No hay fotos disponibles para este lote</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {photos?.map((photo, idx) => (
                  <div key={idx} className="group relative">
                    <div
                      className="aspect-square rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--color-muted)] cursor-pointer hover:border-[var(--color-primary)] transition-all"
                      onClick={() => setLightboxSrc(photo?.signedUrl)}
                    >
                      <img
                        src={photo?.signedUrl}
                        alt={`Fotografía de evidencia del lote ${lote?.loteId} - ${photo?.name}`}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <div className="flex items-center justify-between mt-1.5 px-0.5">
                      <p className="font-caption text-xs text-[var(--color-text-secondary)] truncate flex-1">{photo?.name}</p>
                      <button
                        onClick={() => handleDownload(photo, PHOTOS_BUCKET)}
                        className="ml-1 flex-shrink-0 w-6 h-6 flex items-center justify-center rounded text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-muted)] transition-all"
                        title="Descargar foto"
                      >
                        <Icon name="Download" size={13} color="currentColor" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            documents?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Icon name="FolderOpen" size={36} color="var(--color-text-secondary)" strokeWidth={1.5} />
                <p className="font-caption text-sm text-[var(--color-text-secondary)]">No hay documentos disponibles para este lote</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents?.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 px-3 sm:px-4 py-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] hover:border-[var(--color-primary)] transition-all"
                  >
                    <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] flex-shrink-0">
                      <Icon
                        name={doc?.isPdf ? 'FileText' : 'Image'}
                        size={18}
                        color={doc?.isPdf ? 'var(--color-error)' : 'var(--color-primary)'}
                        strokeWidth={2}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-caption text-xs sm:text-sm text-[var(--color-text-primary)] truncate">{doc?.name}</p>
                      {doc?.size && (
                        <p className="font-caption text-xs text-[var(--color-text-secondary)]">{formatSize(doc?.size)}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!doc?.isPdf && (
                        <button
                          onClick={() => setLightboxSrc(doc?.signedUrl)}
                          className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] transition-all"
                          title="Ver imagen"
                        >
                          <Icon name="Eye" size={15} color="currentColor" strokeWidth={2} />
                        </button>
                      )}
                      {doc?.isPdf && (
                        <a
                          href={doc?.signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] transition-all"
                          title="Ver PDF"
                        >
                          <Icon name="ExternalLink" size={15} color="currentColor" strokeWidth={2} />
                        </a>
                      )}
                      <button
                        onClick={() => handleDownload(doc, DOCS_BUCKET)}
                        className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-card)] transition-all"
                        title="Descargar documento"
                      >
                        <Icon name="Download" size={15} color="currentColor" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
      {/* Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-3 sm:p-4"
          onClick={(e) => {
            e?.stopPropagation();
            setLightboxSrc(null);
          }}
        >
          <div className="relative w-full max-w-4xl flex items-center justify-center">
            <img
              src={lightboxSrc}
              alt="Vista ampliada de archivo del lote"
              className="rounded-lg object-contain"
              style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 80px)' }}
            />
            <button
              onClick={() => setLightboxSrc(null)}
              className="absolute top-2 right-2 sm:top-3 sm:right-3 w-9 h-9 sm:w-10 sm:h-10 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
              aria-label="Cerrar vista ampliada"
            >
              <Icon name="X" size={18} color="white" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
