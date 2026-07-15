import React from 'react';
import Icon from 'components/AppIcon';

const STEP_STATUS_STYLES = {
  completado: { ring: 'ring-emerald-500 bg-emerald-100', iconColor: '#059669', line: 'bg-emerald-500', label: 'text-emerald-800 font-semibold' },
  en_proceso: { ring: 'ring-sky-400 bg-sky-100', iconColor: '#0284c7', line: 'bg-sky-400', label: 'text-sky-700 font-semibold' },
  en_progreso: { ring: 'ring-sky-400 bg-sky-100', iconColor: '#0284c7', line: 'bg-sky-400', label: 'text-sky-700 font-semibold' },
  abierto: { ring: 'ring-amber-400 bg-amber-100', iconColor: '#d97706', line: 'bg-amber-400', label: 'text-amber-700 font-semibold' },
  pendiente: { ring: 'ring-slate-300 bg-slate-100', iconColor: '#94a3b8', line: 'bg-slate-300', label: 'text-slate-600' },
};

function getIconForProcess(nombre) {
  if (!nombre) return 'Circle';
  const n = nombre?.toLowerCase();
  if (n?.includes('afilado')) return 'Scissors';
  if (n?.includes('inspeccion') || n?.includes('inspección') || n?.includes('dimensional') || n?.includes('recibo')) return 'Eye';
  if (n?.includes('recubrimiento') || n?.includes('pvd')) return 'Layers';
  if (n?.includes('final')) return 'ShieldCheck';
  if (n?.includes('maquila')) return 'Factory';
  if (n?.includes('marcado') || n?.includes('etiqueta')) return 'Tag';
  if (n?.includes('lavado') || n?.includes('limpieza')) return 'Droplets';
  if (n?.includes('honeado') || n?.includes('hone')) return 'Zap';
  if (n?.includes('pulido') || n?.includes('canal')) return 'Sparkles';
  if (n?.includes('empaque') || n?.includes('embalaje')) return 'Package';
  if (n?.includes('entrega') || n?.includes('envio') || n?.includes('envío')) return 'Truck';
  if (n?.includes('calidad')) return 'ShieldCheck';
  if (n?.includes('torno') || n?.includes('fresado') || n?.includes('maquinado')) return 'Settings';
  if (n?.includes('soldadura')) return 'Flame';
  if (n?.includes('pintura') || n?.includes('acabado')) return 'PaintBucket';
  if (n?.includes('ensamble') || n?.includes('montaje')) return 'Wrench';
  return 'GitBranch';
}

export default function ProcessRouteSteps({ steps,onStepClick }) {

  //console.log(steps);
  if (!steps || steps?.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--color-muted-foreground)] py-1">
        <Icon name="GitBranch" size={14} color="currentColor" />
        <span>Sin ruta de proceso asignada</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2 items-start">
      {steps?.map((step, idx) => {
        const status = step?.status || 'pendiente';
        const cfg = STEP_STATUS_STYLES?.[status] || STEP_STATUS_STYLES?.pendiente;
        const iconName = getIconForProcess(step?.label);
        return (
          <React.Fragment key={step?.id || idx}>
            <div
              onClick={() => onStepClick?.(step)}
              className={`cursor-pointer ${step.status === 'completado' ? 'hover:scale-105' : ''} flex flex-col items-center gap-1 min-w-[60px]`}
            >
            {/*<div className="flex flex-col items-center gap-1 min-w-[60px]">*/}
              <div className={`w-8 h-8 rounded-full ring-2 flex items-center justify-center flex-shrink-0 ${cfg?.ring}`}>
                <Icon name={iconName} size={14} color={cfg?.iconColor} />
              </div>
              <span className={`text-xs font-caption text-center leading-tight ${cfg?.label}`} style={{ maxWidth: 64 }}>
                {step?.label}
              </span>
              {status === 'completado' && step?.elapsedTime && (
                <span className="flex items-center gap-0.5 text-xs font-data text-emerald-600 bg-emerald-50 border border-emerald-200 rounded px-1 py-0.5 leading-none">
                  <Icon name="Clock" size={9} color="#059669" />
                  {step?.elapsedTime}
                </span>
              )}
              {(status === 'en_proceso' || status === 'en_progreso') && (
                <span className="flex items-center gap-0.5 text-xs font-caption text-sky-600 bg-sky-50 border border-sky-200 rounded px-1 py-0.5 leading-none">
                  <Icon name="Play" size={9} color="#0284c7" />
                  Activo
                </span>
              )}
              {status === 'abierto' && (
                <span className="flex items-center gap-0.5 text-xs font-caption text-amber-700 bg-amber-50 border border-amber-300 rounded px-1 py-0.5 leading-none">
                  <Icon name="AlertCircle" size={9} color="#d97706" />
                  Abierto
                </span>
              )}
              {step?.estimatedTime && status === 'pendiente' && (
                <span className="text-xs font-data text-slate-500">{step?.estimatedTime}</span>
              )}
              {/* Piezas buenas registradas */}
              {step?.piezasBuenas != null && step?.piezasBuenas > 0 && (
                <span className="flex items-center gap-0.5 text-xs font-data text-slate-600 bg-slate-50 border border-slate-200 rounded px-1 py-0.5 leading-none">
                  <Icon name="CheckCircle" size={9} color="#64748b" />
                  {step?.piezasBuenas} pzas
                </span>
              )}
              {/* Operario nombre */}
              {step?.operarioNombre && (
                <span className="flex items-center gap-0.5 text-xs font-caption text-slate-500 leading-none text-center" style={{ maxWidth: 90 }}>
                  <Icon name="User" size={9} color="#94a3b8" />
                  <span className="truncate">{step?.operarioNombre}</span>
                </span>
              )}
            </div>
            {idx < steps?.length - 1 && (
              <div className={`h-0.5 w-6 mt-4 ${cfg?.line} flex-shrink-0`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}