import React, { useRef, useState } from "react";
import Image from "components/AppImage";
import Button from "components/ui/Button";
import Icon from "components/AppIcon";
import { supabase } from "../../../lib/supabase";

const BUCKET = "evidencias-recepcion";

export default function EvidenceCapture({ photos, onPhotosChange, documentoId }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const uploadFileToStorage = async (file) => {
    const ext = file?.name?.split(".")?.pop();
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000);
    const folder = documentoId ? `doc-${documentoId}` : "sin-documento";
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

    const newPhotos = [];
    for (const file of files) {
      try {
        const storagePath = await uploadFileToStorage(file);
        const signedUrl = await getSignedUrl(storagePath);
        newPhotos?.push({
          id: Date.now() + Math.random(),
          src: signedUrl,
          storagePath,
          alt: `Fotografía de evidencia de material recibido - archivo ${file?.name}`,
          name: file?.name,
          size: (file?.size / 1024)?.toFixed(1) + " KB",
          timestamp: new Date()?.toLocaleTimeString("es-MX"),
          uploaded: true,
        });
      } catch (err) {
        console.error("Error subiendo foto:", err);
        setUploadError(`Error al subir ${file?.name}: ${err?.message}`);
      }
    }

    onPhotosChange([...photos, ...newPhotos]);
    setUploading(false);
    e.target.value = "";
  };

  const removePhoto = async (photo) => {
    if (photo?.storagePath) {
      try {
        await supabase?.storage?.from(BUCKET)?.remove([photo?.storagePath]);
      } catch (err) {
        console.error("Error eliminando foto del storage:", err);
      }
    }
    onPhotosChange(photos?.filter((p) => p?.id !== photo?.id));
  };

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-[var(--color-success)] rounded-md">
            <Icon name="Camera" size={18} color="white" strokeWidth={2} />
          </div>
          <div>
            <h2 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">
              Evidencia Fotográfica
            </h2>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">
              {photos?.length} foto{photos?.length !== 1 ? "s" : ""} capturada{photos?.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            variant="outline"
            size="sm"
            iconName={uploading ? "Loader" : "Camera"}
            iconPosition="left"
            onClick={() => !uploading && cameraInputRef?.current?.click()}
            disabled={uploading}
          >
            <span className="hidden sm:inline">Cámara</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName={uploading ? "Loader" : "Upload"}
            iconPosition="left"
            onClick={() => !uploading && fileInputRef?.current?.click()}
            disabled={uploading}
          >
            <span className="hidden sm:inline">{uploading ? "Subiendo..." : "Subir"}</span>
          </Button>
        </div>
      </div>

      {uploadError && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-md">
          <Icon name="AlertCircle" size={14} color="var(--color-error)" strokeWidth={2} />
          <p className="font-caption text-xs text-red-700">{uploadError}</p>
          <button onClick={() => setUploadError(null)} className="ml-auto">
            <Icon name="X" size={12} color="var(--color-error)" strokeWidth={2} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-md">
          <Icon name="Loader" size={14} color="var(--color-primary)" strokeWidth={2} className="animate-spin" />
          <p className="font-caption text-xs text-blue-700">Subiendo fotografías a la base de datos...</p>
        </div>
      )}

      {photos?.length === 0 ? (
        <div
          className="border-2 border-dashed border-[var(--color-border)] rounded-lg p-8 text-center cursor-pointer hover:border-[var(--color-primary)] hover:bg-[var(--color-muted)] transition-all"
          onClick={() => !uploading && fileInputRef?.current?.click()}
        >
          <Icon name="ImagePlus" size={36} color="var(--color-text-secondary)" strokeWidth={1.5} className="mx-auto mb-2" />
          <p className="font-caption text-sm text-[var(--color-text-secondary)]">
            Haga clic para agregar fotografías de evidencia
          </p>
          <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-1 opacity-70">
            JPG, PNG, WEBP — Máx. 10 MB por imagen
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {photos?.map((photo) => (
            <div key={photo?.id} className="relative group">
              <div className="aspect-square overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]">
                <Image
                  src={photo?.src}
                  alt={photo?.alt}
                  className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-200"
                  onClick={() => setLightboxSrc(photo?.src)}
                />
              </div>
              {photo?.uploaded && (
                <div className="absolute top-1 left-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center shadow-sm">
                  <Icon name="Check" size={10} color="white" strokeWidth={3} />
                </div>
              )}
              <button
                onClick={() => removePhoto(photo)}
                className="absolute top-1 right-1 w-6 h-6 bg-[var(--color-error)] text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                aria-label="Eliminar foto"
                style={{ minHeight: "24px", minWidth: "24px" }}
              >
                <Icon name="X" size={12} color="white" strokeWidth={2.5} />
              </button>
              <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-1 truncate">
                {photo?.timestamp}
              </p>
            </div>
          ))}
          <div
            className="aspect-square border-2 border-dashed border-[var(--color-border)] rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[var(--color-primary)] hover:bg-[var(--color-muted)] transition-all"
            onClick={() => !uploading && fileInputRef?.current?.click()}
          >
            <Icon name="Plus" size={20} color="var(--color-text-secondary)" strokeWidth={2} />
            <span className="font-caption text-xs text-[var(--color-text-secondary)] mt-1">Agregar</span>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 bg-black/80 z-[var(--z-modal)] flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <div className="relative max-w-3xl w-full">
            <img
              src={lightboxSrc}
              alt="Vista ampliada de fotografía de evidencia de material recibido en recepción de pedido"
              className="w-full h-auto rounded-lg max-h-[80vh] object-contain"
            />
            <button
              onClick={() => setLightboxSrc(null)}
              className="absolute top-2 right-2 w-10 h-10 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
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