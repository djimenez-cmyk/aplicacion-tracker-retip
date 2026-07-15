import React, { useState,useEffect } from 'react';
import Icon from 'components/AppIcon';
import { StatusBadge, PriorityBadge } from './StatusBadge';
import ProcessRouteSteps from './ProcessRouteSteps';
import { supabase } from 'lib/supabase';

export default function LotCardMobile({ lot, selected, onSelect, onViewDetail }) {
  const [procesSteps, setProcesSteps] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [totalScrap, setTotalScrap] = useState([]);

  const fetchTotalScrap = async (lineaPedidoId) => {
    if (!lineaPedidoId) return 0;

    try {
      const { data, error } = await supabase
        .from('operador_registros')
        .select('piezas_scrap')
        .eq('linea_pedido_id', lineaPedidoId)
        .eq('accion', 'termino');

      if (error || !data) return 0;

      const totalScrap = data.reduce((acc, row) => {
        return acc + (row?.piezas_scrap || 0);
      }, 0);

      return totalScrap;
    } catch {
      return 0;
    }
  };
  //console.log("entro a mobile");
  
  useEffect(() => {
    const loadScrap = async () => {
      const scrap = await fetchTotalScrap(lot?.id);
      setTotalScrap(scrap);
    };

    if (lot?.id) loadScrap();
  }, [lot?.id]);
  useEffect(() => {
    //console.log("YA ENTRO A BUSCAR");
    //console.log(expanded);
    //console.log(lot?.herramienta_id);
    if (!expanded || !lot?.herramienta_id) {
      setProcesSteps([]);
      return;
    }
    let cancelled = false;
    Promise.all([
      supabase
        ?.from('herramienta_procesos')
        ?.select('id, orden, proceso_id, cat_procesos(id, nombre)')
        ?.eq('herramienta_id', lot?.herramienta_id)
        ?.order('orden', { ascending: true }),
      supabase
        ?.from('operador_registros')
        ?.select('proceso_id, accion, piezas_buenas, piezas_scrap, user_id, cat_usuarios(nombre)')
        ?.eq('linea_pedido_id', lot?.id)
        .order('created_at', { ascending: true }),
    ])?.then(([hpResult, regResult]) => {
      const { data: hpData, error: hpError } = hpResult;
      const { data: regData, error: regError } = regResult;
      if (cancelled) return;
      if (!hpError && hpData) {
        // Build a map: proceso_id -> { hasInicio, hasTermino, piezasBuenas, piezasScrap, operarioNombre }
        const regMap = {};
        if (!regError && regData) {
          regData?.forEach(r => {
            if (!regMap?.[r?.proceso_id]) {
              regMap[r?.proceso_id] = {
                hasInicio: false,
                hasTermino: false,
                lastAccion: null,
                lastDate: null,
                piezasBuenas: 0,
                piezasScrap: 0,
                operarioNombre: null,
              };
            }

            if (!regMap[r.proceso_id].lastDate || new Date(r.created_at) > new Date(regMap[r.proceso_id].lastDate)) {
              regMap[r.proceso_id].lastDate = r.created_at;
              regMap[r.proceso_id].lastAccion = r.accion;
            }

            if (r?.accion === 'inicio') regMap[r?.proceso_id].hasInicio = true;
            if (r?.accion === 'termino') {
              regMap[r?.proceso_id].hasTermino = true;
              regMap[r?.proceso_id].piezasBuenas = (regMap?.[r?.proceso_id]?.piezasBuenas || 0) + (r?.piezas_buenas || 0);
              regMap[r?.proceso_id].piezasScrap = (regMap?.[r?.proceso_id]?.piezasScrap || 0) + (r?.piezas_scrap || 0);
              if (r?.cat_usuarios?.nombre) {
                regMap[r?.proceso_id].operarioNombre = r?.cat_usuarios?.nombre;
              }
            }
          });
        }
        //console.log(regMap);
        // Compute expected pieces per process (lot qty minus scrap from prior processes)
        let expectedPieces = lot?.cantidad || 0;

        const steps = hpData?.map((hp, idx) => {
          const reg = regMap?.[hp?.proceso_id];
          const currentExpected = expectedPieces;
          const totalRegistered = (reg?.piezasBuenas || 0) + (reg?.piezasScrap || 0);

          let status = 'pendiente';
          if (reg?.lastAccion === 'inicio') {
            status = 'en_progreso';
          }

          // 2) Si lo último fue termino → ahora sí validas cantidades
          else if (reg?.lastAccion === 'termino') {
            if (totalRegistered < currentExpected) {
              status = 'abierto';
            } else {
              status = 'completado';
            }
          }
          /*
          if (reg?.hasTermino) {
            if (totalRegistered < currentExpected) {
              status = 'abierto';
            } else {
              status = 'completado';
            }
          } else if (reg?.hasInicio) {
            status = 'en_progreso';
          }
          */

          // Only buenas advance to next process
          if (reg?.hasTermino && totalRegistered >= currentExpected) {
            expectedPieces = reg?.piezasBuenas || 0;
          }

          return {
            id: hp?.id,
            label: hp?.cat_procesos?.nombre || `Proceso ${idx + 1}`,
            status,
            type: hp?.cat_procesos?.nombre,
            piezasBuenas: reg?.piezasBuenas || 0,
            operarioNombre: reg?.operarioNombre || null,
          };
        });
        setProcesSteps(steps);
        console.log(steps);
      }
    });

    return () => { cancelled = true; };
  }, [expanded, lot?.herramienta_id, lot?.id]);
  return (
    <div className={`bg-[var(--color-card)] border rounded-lg overflow-hidden transition-all ${selected ? 'border-blue-400 ring-1 ring-blue-300' : 'border-[var(--color-border)]'}`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(lot?.id)}
            className="mt-1 w-4 h-4 rounded border-[var(--color-border)] accent-[var(--color-primary)] cursor-pointer flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                className="font-data text-sm font-semibold text-[var(--color-primary)] hover:underline focus:outline-none"
              >
                {lot?.idLote}
              </button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={lot?.estado} />
              {lot?.prioridad && <PriorityBadge priority={lot?.prioridad} />}
            </div>
            <p className="text-sm font-medium text-[var(--color-foreground)] mt-1">Herramienta: {lot?.numeroParte}</p>

            <div className="text-sm line-clamp-2 break-words">
              {lot?.herramienta_descripcion || "Sin Descripcion"}
            </div>


            <div className="text-sm line-clamp-2 break-words">
              {lot?.herramienta_descripcion_tc || "Sin Descripcion TC"}
            </div>

            <p className="text-xs text-[var(--color-muted-foreground)] truncate">Scrap: {totalScrap}</p>
            <div className="flex flex-wrap gap-3 mt-2 text-xs text-[var(--color-muted-foreground)]">
              <span className="flex items-center gap-1">
                <Icon name="MapPin" size={12} color="currentColor" />
                {lot?.ubicacionActual}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="Package" size={12} color="currentColor" />
                {lot?.cantidad} pzas
              </span>
              <span className="flex items-center gap-1">
                <Icon name="User" size={12} color="currentColor" />
                {lot?.cliente}
              </span>
            </div>
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded hover:bg-[var(--color-muted)] transition-colors"
          >
            <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size={16} color="var(--color-muted-foreground)" />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-[var(--color-border)] bg-slate-50 px-4 py-3 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            {/*
            <div>
              <span className="text-[var(--color-muted-foreground)]">ID Proceso</span>
              <p className="font-data font-medium text-[var(--color-foreground)]">{lot?.idProceso}</p>
            </div>
            */}
            <div>
              <span className="text-[var(--color-muted-foreground)]">ODC</span>
              <p className="font-medium text-[var(--color-foreground)]">{lot?.odc}</p>
            </div>
            {/*
            <div>
              <span className="text-[var(--color-muted-foreground)]">Tipo Servicio</span>
              <p className="font-medium text-[var(--color-foreground)]">{lot?.tipoServicio}</p>
            </div>
            */}
            <div>
              <span className="text-[var(--color-muted-foreground)]">Compromiso</span>
              <p className="font-medium text-[var(--color-foreground)]">{lot?.fechaCompromiso}</p>
            </div>
          </div>
          <div>
            <span className="text-xs text-[var(--color-muted-foreground)] block mb-2">Ruta de Proceso</span>
            <ProcessRouteSteps steps={procesSteps} />
          </div>
        </div>
      )}
    </div>
  );
}