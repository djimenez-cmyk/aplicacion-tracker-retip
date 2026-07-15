import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Image from 'components/AppImage';
import Button from 'components/ui/Button';

const MOCK_PHOTOS = [
{
  id: 1,
  src: "https://img.rocket.new/generatedImages/rocket_gen_img_1677a3409-1773105071645.png",
  alt: 'Close-up inspection of precision metal cutting tool showing edge wear patterns and surface finish quality',
  timestamp: '10:23:45',
  label: 'Vista general del lote'
},
{
  id: 2,
  src: "https://img.rocket.new/generatedImages/rocket_gen_img_19baa500f-1773105075402.png",
  alt: 'Detailed measurement of industrial drill bit diameter using precision caliper instrument in manufacturing environment',
  timestamp: '10:24:12',
  label: 'Detalle de filo'
}];


export default function PhotoEvidence({ photos, onAddPhoto }) {
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [localPhotos, setLocalPhotos] = useState(MOCK_PHOTOS);

  const handleSimulateCapture = () => {
    const newPhoto = {
      id: Date.now(),
      src: `https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400`,
      alt: 'Quality inspection evidence photo showing manufacturing lot components under inspection lighting conditions',
      timestamp: new Date()?.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      label: `Evidencia ${localPhotos?.length + 1}`
    };
    setLocalPhotos((prev) => [...prev, newPhoto]);
    if (onAddPhoto) onAddPhoto(newPhoto);
  };

  const handleRemove = (id) => {
    setLocalPhotos((prev) => prev?.filter((p) => p?.id !== id));
  };

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)]">
          Evidencia Fotográfica
        </h3>
        <span className="font-caption text-xs text-[var(--color-text-secondary)] bg-[var(--color-muted)] px-2 py-1 rounded-full">
          {localPhotos?.length} foto{localPhotos?.length !== 1 ? 's' : ''}
        </span>
      </div>
      {/* Photo Grid */}
      {localPhotos?.length > 0 &&
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          {localPhotos?.map((photo) =>
        <div key={photo?.id} className="relative group rounded-[var(--radius-sm)] overflow-hidden border border-[var(--color-border)] aspect-square">
              <Image
            src={photo?.src}
            alt={photo?.alt}
            className="w-full h-full object-cover" />
          
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                <button
              onClick={() => setPreviewPhoto(photo)}
              className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform"
              aria-label="Ver foto completa">
              
                  <Icon name="ZoomIn" size={15} color="var(--color-foreground)" strokeWidth={2} />
                </button>
                <button
              onClick={() => handleRemove(photo?.id)}
              className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform"
              aria-label="Eliminar foto">
              
                  <Icon name="Trash2" size={15} color="white" strokeWidth={2} />
                </button>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                <p className="font-caption text-xs text-white truncate">{photo?.label}</p>
                <p className="font-data text-xs text-white/70">{photo?.timestamp}</p>
              </div>
            </div>
        )}
        </div>
      }
      <Button
        variant="outline"
        iconName="Camera"
        iconPosition="left"
        fullWidth
        onClick={handleSimulateCapture}>
        
        Capturar Fotografía
      </Button>
      {/* Preview Modal */}
      {previewPhoto &&
      <div
        className="fixed inset-0 bg-black/80 z-[var(--z-modal)] flex items-center justify-center p-4"
        onClick={() => setPreviewPhoto(null)}>
        
          <div className="relative max-w-2xl w-full" onClick={(e) => e?.stopPropagation()}>
            <button
            onClick={() => setPreviewPhoto(null)}
            className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
            aria-label="Cerrar vista previa">
            
              <Icon name="X" size={24} color="currentColor" strokeWidth={2} />
            </button>
            <Image
            src={previewPhoto?.src}
            alt={previewPhoto?.alt}
            className="w-full rounded-[var(--radius-md)] object-contain max-h-[70vh]" />
          
            <div className="mt-2 text-center">
              <p className="font-caption text-sm text-white">{previewPhoto?.label}</p>
              <p className="font-data text-xs text-white/60">{previewPhoto?.timestamp}</p>
            </div>
          </div>
        </div>
      }
    </div>);

}