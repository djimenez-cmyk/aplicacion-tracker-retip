import React, { useEffect, useState } from 'react';
import { supabase } from 'lib/supabase';
import Icon from 'components/AppIcon';

export default function HistorialOrdenes() {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrdenes();
  }, []);

  function printReport(orden, proceso, lotes) {
    const win = window.open('', '_blank');
    if (!win) return;
    const rows = lotes?.map(l => `
      <tr>
        <td style="border:1px solid #ccc;padding:6px">${l?.lote_id}</td>
        <td style="border:1px solid #ccc;padding:6px">${l?.numero_parte || '-'}</td>
        <td style="border:1px solid #ccc;padding:6px">${l?.cliente || '-'}</td>
        <td style="border:1px solid #ccc;padding:6px">${l?.cantidad || '-'}</td>
      </tr>`)?.join('');
    win?.document?.write(`
      <html><head><title>Orden de Salida ${orden}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th{background:#f3f4f6;border:1px solid #ccc;padding:8px;text-align:left}</style>
      </head><body>
      <h2 style="color:#1e40af">Orden de Salida a Proceso Externo</h2>
      <p><strong>Número de Orden:</strong> ${orden}</p>
      <p><strong>Proceso:</strong> ${proceso?.nombre || '-'} ${proceso?.proveedor ? `(${proceso?.proveedor})` : ''}</p>
      <p><strong>Fecha:</strong> ${new Date()?.toLocaleString('es-MX')}</p>
      <p><strong>Total de lotes:</strong> ${lotes?.length}</p>
      <br/>
      <table><thead><tr><th>Lote ID</th><th>Número de Parte</th><th>Cliente</th><th>Cantidad</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <br/><p style="color:#6b7280;font-size:12px">Generado por Neuronize Tracker</p>
      </body></html>`);
    win?.document?.close();
    win?.print();
  }

  const fetchOrdenes = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('ordenes_externas')
      .select(`
        id,
        numero_orden,
        created_at,
        cat_procesos(nombre, proveedor),
        ordenes_externas_lotes(
          lote_id,
          lineas_pedido(
            numero_parte,
            cantidad,
            documentos_cliente(
              cat_clientes(nombre)
            )
          )
        )
      `)
      .order('created_at', { ascending: false });

    if (!error) setOrdenes(data || []);
    setLoading(false);
  };

  const handleReimprimir = (orden) => {
    const lotes = orden.ordenes_externas_lotes.map(l => ({
      lote_id: l.lote_id,
      numero_parte: l.lineas_pedido?.numero_parte,
      cliente: l.lineas_pedido?.documentos_cliente?.cat_clientes?.nombre,
      cantidad: l.lineas_pedido?.cantidad,
    }));

    printReport(
      orden.numero_orden,
      orden.cat_procesos,
      lotes
    );
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Historial de Órdenes</h2>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 text-left">Orden</th>
                <th className="px-4 py-2 text-left">Proceso</th>
                <th className="px-4 py-2 text-left">Fecha</th>
                <th className="px-4 py-2 text-left">Lotes</th>
                <th className="px-4 py-2 text-left">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {ordenes.map(o => (
                <tr key={o.id} className="border-t">
                  <td className="px-4 py-2">{o.numero_orden}</td>
                  <td className="px-4 py-2">
                    {o.cat_procesos?.nombre}
                  </td>
                  <td className="px-4 py-2">
                    {new Date(o.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2">
                    {o.ordenes_externas_lotes.length}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => handleReimprimir(o)}
                      className="text-primary flex items-center gap-1"
                    >
                      <Icon name="Printer" size={14} />
                      Reimprimir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}