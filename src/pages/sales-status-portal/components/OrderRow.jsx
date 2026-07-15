import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';
import LotDetailRow from './LotDetailRow';
import { generateLotLabelsPDF } from "../../../utils/generateLotLabels";

export default function OrderRow({ order }) {
  //console.log(order)
  const [expanded, setExpanded] = useState(false);
  const isDelayed = order?.estado === 'retrasado';
  const handleDownloadLotLabel = async () => {
      //console.log("Boton de descarga");
      
      await generateLotLabelsPDF({
        documentId: order.idDocumento || "",
        customerName: order.cliente,
        receptionDate: order.fechaRecepcion || null,
        lines: order.lotes,
    });
    
  }
  

  return (
    <>
      <tr
        className={`border-b border-[var(--color-border)] cursor-pointer hover:bg-[var(--color-muted)] transition-colors ${isDelayed ? 'bg-red-50/50' : 'bg-[var(--color-card)]'}`}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-3 md:px-4 py-3 md:py-4">
          <div className="flex items-center gap-2">
            <button
              className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
              aria-label={expanded ? 'Colapsar lotes' : 'Expandir lotes'}
            >
              <Icon name={expanded ? 'ChevronDown' : 'ChevronRight'} size={16} color="currentColor" strokeWidth={2} />
            </button>
            <div>
              <div className="font-data text-sm font-medium text-[var(--color-text-primary)]">{order?.idDocumento}</div>
              <div className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5">{order?.fechaRecepcion}</div>
            </div>
          </div>
        </td>
        <td className="px-3 md:px-4 py-3 md:py-4">
          <div className="font-caption text-sm text-[var(--color-text-primary)] font-medium line-clamp-1">{order?.cliente}</div>
          <div className="font-caption text-xs text-[var(--color-text-secondary)] mt-0.5 hidden sm:block">{order?.contacto}</div>
        </td>
        <td className="px-3 md:px-4 py-3 md:py-4 hidden md:table-cell">
          <div className="flex items-center gap-1.5">
            <span className="font-data text-sm font-medium text-[var(--color-text-primary)]">{order?.lotesTerminados}</span>
            <span className="font-caption text-xs text-[var(--color-text-secondary)]">/ {order?.totalLotes} lotes</span>
          </div>
          {/*
          <div className="mt-1.5 w-28 lg:w-40">
            <ProgressBar percent={order?.avanceGeneral} />
          </div>
          */}
        </td>
        <td className="px-3 md:px-4 py-3 md:py-4">
          <StatusBadge status={order?.estado} />
        </td>
        <td className="px-3 md:px-4 py-3 md:py-4 hidden lg:table-cell">
          <div className={`font-caption text-sm ${isDelayed ? 'text-red-600 font-semibold' : 'text-[var(--color-text-primary)]'}`}>
            {isDelayed && <Icon name="AlertTriangle" size={14} color="currentColor" strokeWidth={2} className="inline mr-1" />}
            {order?.fechaCompromiso}
          </div>
          {isDelayed && (
            <div className="font-caption text-xs text-red-500 mt-0.5">{order?.diasRetraso} días de retraso</div>
          )}
        </td>
        <td className="px-3 md:px-4 py-3 md:py-4 hidden sm:table-cell">
          <span className={`inline-flex items-center px-2 py-0.5 rounded font-caption text-xs font-medium ${
            order?.prioridad === 'alta' ? 'bg-red-100 text-red-700' :
            order?.prioridad === 'media'? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'
          }`}>
            {order?.prioridad === 'alta' ? 'Alta' : order?.prioridad === 'media' ? 'Media' : 'Baja'}
          </span>
        </td>
        <td className="py-2 px-2">
          <button
            onClick={() => handleDownloadLotLabel()}
            className="flex items-center justify-center w-8 h-8 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:bg-red-50 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Descargar Hoja"
          >
            <Icon name="Download" size={15} color="currentColor" strokeWidth={2} />
          </button>
        </td>
        
      </tr>
      {/* Expanded Lot Details */}
      {expanded && (
        <>
          <tr className="bg-[var(--color-muted)]">
            <td colSpan={6} className="px-4 py-2">
              <div className="flex items-center gap-2 text-xs font-caption text-[var(--color-text-secondary)]">
                <Icon name="Layers" size={14} color="currentColor" strokeWidth={2} />
                <span className="font-medium">Detalle de Lotes — {order?.idDocumento}</span>
                <span className="ml-auto">{order?.lotes?.length} lote{order?.lotes?.length !== 1 ? 's' : ''}</span>
              </div>
            </td>
          </tr>
          <tr className="bg-[var(--color-muted)]">
            <td colSpan={6} className="px-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium">Lote / Parte</th>
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium hidden sm:table-cell">Proceso / Ubicación</th>
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium">Piezas</th>
                    {/*
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium hidden md:table-cell">Avance</th>
                    */}
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium">Estado</th>
                    <th className="px-3 md:px-4 py-2 text-left font-caption text-xs text-[var(--color-text-secondary)] font-medium hidden lg:table-cell">Fecha Est.</th>
                  </tr>
                </thead>
                <tbody>
                  {order?.lotes?.map(lot => (
                    <LotDetailRow key={lot?.idLote} lot={lot} />
                  ))}
                </tbody>
              </table>
            </td>
          </tr>
        </>
      )}
    </>
  );
}