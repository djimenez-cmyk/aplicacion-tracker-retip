import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const HISTORY = [
  {
    id: 'INS-001',
    id_lote: 'LT-2024-0887',
    numero_parte: 'BRO-12-4F',
    inspector: 'Carlos Mendoza',
    fecha: '09/03/2026',
    hora: '14:32',
    resultado: 'aprobado',
    piezas_buenas: 48,
    piezas_scrap: 2,
    comentarios: 'Lote aprobado con 2 piezas con desgaste menor en filo secundario. Dentro de tolerancia.',
  },
  {
    id: 'INS-002',
    id_lote: 'LT-2024-0881',
    numero_parte: 'FRS-08-2A',
    inspector: 'Ana Gutiérrez',
    fecha: '09/03/2026',
    hora: '11:15',
    resultado: 'scrap',
    piezas_buenas: 30,
    piezas_scrap: 20,
    comentarios: 'Recubrimiento irregular en 20 piezas. Se detectó contaminación en el proceso de PVD.',
  },
  {
    id: 'INS-003',
    id_lote: 'LT-2024-0875',
    numero_parte: 'DRL-16-6C',
    inspector: 'Roberto Sánchez',
    fecha: '08/03/2026',
    hora: '16:48',
    resultado: 'aprobado',
    piezas_buenas: 100,
    piezas_scrap: 0,
    comentarios: 'Lote completo aprobado. Excelente acabado superficial.',
  },
  {
    id: 'INS-004',
    id_lote: 'LT-2024-0869',
    numero_parte: 'END-10-3B',
    inspector: 'Carlos Mendoza',
    fecha: '08/03/2026',
    hora: '09:22',
    resultado: 'aprobado',
    piezas_buenas: 75,
    piezas_scrap: 5,
    comentarios: 'Aprobado. 5 piezas con micro-fisuras superficiales separadas para revisión adicional.',
  },
];

export default function InspectionHistory() {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-[var(--radius-md)] p-4 md:p-6">
      <h3 className="font-heading font-semibold text-base text-[var(--color-text-primary)] mb-4">
        Historial de Inspecciones
      </h3>
      <div className="space-y-2">
        {HISTORY?.map((item) => (
          <div
            key={item?.id}
            className="border border-[var(--color-border)] rounded-[var(--radius-sm)] overflow-hidden"
          >
            <button
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--color-muted)] transition-colors text-left"
              onClick={() => setExpanded(expanded === item?.id ? null : item?.id)}
              style={{ minHeight: '52px' }}
            >
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${item?.resultado === 'aprobado' ? 'bg-green-500' : 'bg-red-500'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-data text-sm font-medium text-[var(--color-text-primary)]">{item?.id_lote}</span>
                  <span className="font-caption text-xs text-[var(--color-text-secondary)]">— {item?.numero_parte}</span>
                </div>
                <p className="font-caption text-xs text-[var(--color-text-secondary)]">
                  {item?.inspector} · {item?.fecha} {item?.hora}
                </p>
              </div>
              <span className={`flex-shrink-0 px-2 py-0.5 rounded-full font-caption text-xs font-medium ${item?.resultado === 'aprobado' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {item?.resultado?.toUpperCase()}
              </span>
              <Icon name={expanded === item?.id ? 'ChevronUp' : 'ChevronDown'} size={16} color="var(--color-text-secondary)" strokeWidth={2} />
            </button>

            {expanded === item?.id && (
              <div className="px-4 pb-4 pt-2 bg-[var(--color-muted)] border-t border-[var(--color-border)]">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                  <div>
                    <p className="font-caption text-xs text-[var(--color-text-secondary)]">Piezas Buenas</p>
                    <p className="font-data text-sm font-medium text-green-600">{item?.piezas_buenas}</p>
                  </div>
                  <div>
                    <p className="font-caption text-xs text-[var(--color-text-secondary)]">Piezas Scrap</p>
                    <p className="font-data text-sm font-medium text-red-600">{item?.piezas_scrap}</p>
                  </div>
                  <div>
                    <p className="font-caption text-xs text-[var(--color-text-secondary)]">Inspector</p>
                    <p className="font-caption text-sm font-medium text-[var(--color-text-primary)]">{item?.inspector}</p>
                  </div>
                </div>
                {item?.comentarios && (
                  <div>
                    <p className="font-caption text-xs text-[var(--color-text-secondary)] mb-1">Comentarios</p>
                    <p className="font-body text-sm text-[var(--color-text-primary)] leading-relaxed">{item?.comentarios}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}