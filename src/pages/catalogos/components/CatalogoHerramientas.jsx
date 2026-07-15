import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const CLIENTES_OPCIONES = [
  { id: 1, nombre: 'Metalúrgica del Norte S.A.' },
  { id: 2, nombre: 'Automotriz Bajío S.A. de C.V.' },
  { id: 3, nombre: 'Aeroespacial Sonora S.A.' },
  { id: 4, nombre: 'Maquinados Precisión S.A.' },
  { id: 5, nombre: 'Industrias Frontera S.A.' },
  { id: 6, nombre: 'Componentes Electrónicos MX' },
];

const PROCESOS_DISPONIBLES = [
  { id: 'p1', nombre: 'Inspección Recibo' },
  { id: 'p2', nombre: 'Marcado' },
  { id: 'p3', nombre: 'Lavado y Limpieza' },
  { id: 'p4', nombre: 'Afilado Total' },
  { id: 'p5', nombre: 'Honeado' },
  { id: 'p6', nombre: 'Pulido de Canales' },
  { id: 'p7', nombre: 'Recubrimiento PVD' },
  { id: 'p8', nombre: 'Empaque y Etiqueta' },
  { id: 'p9', nombre: 'Entrega' },
  { id: 'p10', nombre: 'Inspección Dimensional' },
];

const INITIAL_HERRAMIENTAS = [
  {
    id: 1, numeroParte: 'END-8MM-4FL', descripcion: 'Fresa de punta esférica 8mm 4 flautas carburo sólido', clienteId: 1, estado: true,
    procesos: [
      { id: 'p1', nombre: 'Inspección Recibo' }, { id: 'p2', nombre: 'Marcado' }, { id: 'p3', nombre: 'Lavado y Limpieza' },
      { id: 'p4', nombre: 'Afilado Total' }, { id: 'p5', nombre: 'Honeado' }, { id: 'p6', nombre: 'Pulido de Canales' },
      { id: 'p8', nombre: 'Empaque y Etiqueta' }, { id: 'p9', nombre: 'Entrega' },
    ]
  },
  {
    id: 2, numeroParte: 'DRL-12MM-TW', descripcion: 'Broca helicoidal 12mm acero rápido HSS recubrimiento TiN', clienteId: 2, estado: true,
    procesos: [
      { id: 'p1', nombre: 'Inspección Recibo' }, { id: 'p3', nombre: 'Lavado y Limpieza' },
      { id: 'p4', nombre: 'Afilado Total' }, { id: 'p5', nombre: 'Honeado' },
      { id: 'p8', nombre: 'Empaque y Etiqueta' }, { id: 'p9', nombre: 'Entrega' },
    ]
  },
  {
    id: 3, numeroParte: 'TAP-M8-HSS', descripcion: 'Macho de roscar M8 acero rápido HSS-E', clienteId: 3, estado: true,
    procesos: [
      { id: 'p1', nombre: 'Inspección Recibo' }, { id: 'p2', nombre: 'Marcado' },
      { id: 'p4', nombre: 'Afilado Total' }, { id: 'p7', nombre: 'Recubrimiento PVD' },
      { id: 'p8', nombre: 'Empaque y Etiqueta' }, { id: 'p9', nombre: 'Entrega' },
    ]
  },
  {
    id: 4, numeroParte: 'RMR-16MM-3FL', descripcion: 'Escariador 16mm 3 flautas carburo sólido', clienteId: 1, estado: true,
    procesos: [
      { id: 'p1', nombre: 'Inspección Recibo' }, { id: 'p3', nombre: 'Lavado y Limpieza' },
      { id: 'p4', nombre: 'Afilado Total' }, { id: 'p5', nombre: 'Honeado' }, { id: 'p6', nombre: 'Pulido de Canales' },
      { id: 'p10', nombre: 'Inspección Dimensional' }, { id: 'p8', nombre: 'Empaque y Etiqueta' }, { id: 'p9', nombre: 'Entrega' },
    ]
  },
  {
    id: 5, numeroParte: 'INS-25MM-IC', descripcion: 'Inserto de corte 25mm carburo cementado CNMG', clienteId: 4, estado: false,
    procesos: [
      { id: 'p1', nombre: 'Inspección Recibo' }, { id: 'p2', nombre: 'Marcado' },
      { id: 'p8', nombre: 'Empaque y Etiqueta' }, { id: 'p9', nombre: 'Entrega' },
    ]
  },
];

const EMPTY_FORM = { numero_parte: '', descripcion: '', descripcion_tc: '', descripcion_rec: '', cliente_id: '', estado: true, procesos: [] };

// Process Order Manager sub-component
function ProcessOrderManager({ procesos, allProcesos, onChange }) {
  const moveUp = (index) => {
    if (index === 0) return;
    const updated = [...procesos];
    [updated[index - 1], updated[index]] = [updated?.[index], updated?.[index - 1]];
    onChange(updated);
  };

  const moveDown = (index) => {
    if (index === procesos?.length - 1) return;
    const updated = [...procesos];
    [updated[index], updated[index + 1]] = [updated?.[index + 1], updated?.[index]];
    onChange(updated);
  };

  const removeProcess = (index) => {
    onChange(procesos?.filter((_, i) => i !== index));
  };

  const addProcess = (proceso) => {
    if (procesos?.find(p => p?.proceso_id === proceso?.id)) return;
    onChange([...procesos, { proceso_id: proceso?.id, nombre: proceso?.nombre }]);
  };

  const available = allProcesos?.filter(p => !procesos?.find(ap => ap?.proceso_id === p?.id));



  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-foreground">Procesos asignados y orden</label>
        <span className="text-xs text-text-secondary">{procesos?.length} proceso(s)</span>
      </div>
      <div className="border border-border rounded-lg overflow-hidden">
        {procesos?.length === 0 ? (
          <div className="py-6 text-center text-sm text-text-secondary">
            <Icon name="GitBranch" size={24} className="mx-auto mb-2 opacity-40" />
            <p>Sin procesos asignados</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {procesos?.map((proceso, index) => (
              <div key={proceso?.proceso_id} className="flex items-center gap-2 px-3 py-2 bg-background hover:bg-muted/30 transition-colors">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {index + 1}
                </span>
                <span className="flex-1 text-sm text-foreground">{proceso?.nombre}</span>
                <div className="flex items-center gap-0.5">
                  <button type="button" onClick={() => moveUp(index)} disabled={index === 0}
                    className="p-1 rounded hover:bg-muted text-text-secondary hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors" title="Subir">
                    <Icon name="ChevronUp" size={14} />
                  </button>
                  <button type="button" onClick={() => moveDown(index)} disabled={index === procesos?.length - 1}
                    className="p-1 rounded hover:bg-muted text-text-secondary hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors" title="Bajar">
                    <Icon name="ChevronDown" size={14} />
                  </button>
                  <button type="button" onClick={() => removeProcess(index)}
                    className="p-1 rounded hover:bg-red-50 text-text-secondary hover:text-red-600 transition-colors" title="Quitar proceso">
                    <Icon name="X" size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {available?.length > 0 && (
        <div>
          <p className="text-xs text-text-secondary mb-2">Agregar proceso:</p>
          <div className="flex flex-wrap gap-1.5">
            {available?.map(p => (
              <button key={p?.id} type="button" onClick={() => addProcess(p)}
                className="flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-dashed border-border text-text-secondary hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors">
                <Icon name="Plus" size={11} />
                {p?.nombre}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CatalogoHerramientas() {
  const [herramientas, setHerramientas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [allProcesos, setAllProcesos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterCliente, setFilterCliente] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHerramienta, setEditingHerramienta] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);

  // PDF states
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [removePdfOnSave, setRemovePdfOnSave] = useState(false);
  const pdfInputRef = useRef(null);
  const quickUploadRefs = useRef({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [herramientasRes, clientesRes, procesosRes] = await Promise.all([
        supabase?.from('cat_herramientas')?.select(`
            *,
            cat_clientes(id, nombre),
            herramienta_procesos(id, proceso_id, orden, cat_procesos(id, nombre))
          `)?.order('created_at', { ascending: true }),
        supabase?.from('cat_clientes')?.select('id, nombre')?.eq('estado', true)?.order('nombre'),
        supabase?.from('cat_procesos')?.select('id, nombre, orden')?.eq('estado', true)?.order('orden'),
      ]);

      if (herramientasRes?.error) throw herramientasRes?.error;
      if (clientesRes?.error) throw clientesRes?.error;
      if (procesosRes?.error) throw procesosRes?.error;

      // Normalize herramientas: sort procesos by orden
      const normalized = (herramientasRes?.data || [])?.map(h => ({
        ...h,
        procesos: (h?.herramienta_procesos || [])
          ?.sort((a, b) => a?.orden - b?.orden)
          ?.map(hp => ({
            proceso_id: hp?.proceso_id,
            nombre: hp?.cat_procesos?.nombre || '',
            hp_id: hp?.id,
          })),
      }));

      setHerramientas(normalized);
      setClientes(clientesRes?.data || []);
      setAllProcesos(procesosRes?.data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = useMemo(() => {
    return herramientas?.filter(h => {
      const matchSearch = h?.numero_parte?.toLowerCase()?.includes(search?.toLowerCase()) ||
        h?.descripcion?.toLowerCase()?.includes(search?.toLowerCase());
      const matchCliente = filterCliente ? h?.cliente_id === filterCliente : true;
      const matchEstado = filterEstado === '' ? true : filterEstado === 'activo' ? h?.estado : !h?.estado;
      return matchSearch && matchCliente && matchEstado;
    });
  }, [herramientas, search, filterCliente, filterEstado]);

  const getClienteNombre = (h) => h?.cat_clientes?.nombre || clientes?.find(c => c?.id === h?.cliente_id)?.nombre || '—';

  const openCreate = () => {
    setEditingHerramienta(null);
    setForm({ ...EMPTY_FORM, procesos: [] });
    setPdfFile(null);
    setRemovePdfOnSave(false);
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditingHerramienta(h);
    setForm({
      numero_parte: h?.numero_parte || '',
      descripcion: h?.descripcion || '',
      descripcion_tc: h?.descripcion_tc || '',
      descripcion_rec: h?.descripcion_rec || '',
      cliente_id: h?.cliente_id || '',
      estado: h?.estado ?? true,
      procesos: [...(h?.procesos || [])],
    });
    setPdfFile(null);
    setRemovePdfOnSave(false);
    setModalOpen(true);
  };

  // Upload PDF to Supabase Storage
  const uploadPdf = async (herramientaId, file) => {
    const ext = file?.name?.split('.')?.pop();
    const filePath = `herramientas/${herramientaId}/${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase?.storage
      ?.from('herramientas_pdfs')
      ?.upload(filePath, file, { upsert: true, contentType: 'application/pdf' });
    if (uploadErr) throw uploadErr;
    return filePath;
  };

  // Delete PDF from storage
  const deletePdfFromStorage = async (pdfPath) => {
    if (!pdfPath) return;
    await supabase?.storage?.from('herramientas_pdfs')?.remove([pdfPath]);
  };

  // Get signed URL for PDF
  const getPdfSignedUrl = async (pdfPath) => {
    const { data, error } = await supabase?.storage
      ?.from('herramientas_pdfs')
      ?.createSignedUrl(pdfPath, 300); // 5 min expiry
    if (error) throw error;
    return data?.signedUrl;
  };

  const handleViewPdf = async (h) => {
    if (!h?.pdf_path) return;
    setPdfLoadingId(h?.id);
    try {
      const url = await getPdfSignedUrl(h?.pdf_path);
      window.open(url, '_blank');
    } catch (err) {
      setError('Error al abrir el PDF: ' + (err?.message || ''));
    } finally {
      setPdfLoadingId(null);
    }
  };

  const handleDownloadPdf = async (h) => {
    if (!h?.pdf_path) return;
    setPdfLoadingId(h?.id);
    try {
      const url = await getPdfSignedUrl(h?.pdf_path);
      const a = document.createElement('a');
      a.href = url;
      a.download = h?.numero_parte + '.pdf';
      document.body?.appendChild(a);
      a?.click();
      document.body?.removeChild(a);
    } catch (err) {
      setError('Error al descargar el PDF: ' + (err?.message || ''));
    } finally {
      setPdfLoadingId(null);
    }
  };

  const handleQuickUploadPdf = async (h, file) => {
    if (!file) return;
    if (file?.size > 20 * 1024 * 1024) {
      setError('El archivo PDF no puede superar 20 MB');
      return;
    }
    setPdfLoadingId(h?.id);
    try {
      // Remove old PDF if exists
      if (h?.pdf_path) {
        await deletePdfFromStorage(h?.pdf_path);
      }
      let newPdfPath = await uploadPdf(h?.id, file);
      const { error: err } = await supabase?.from('cat_herramientas')
        ?.update({ pdf_path: newPdfPath, updated_at: new Date()?.toISOString() })
        ?.eq('id', h?.id);
      if (err) throw err;
      await fetchData();
    } catch (err) {
      setError('Error al subir el PDF: ' + (err?.message || ''));
    } finally {
      setPdfLoadingId(null);
      if (quickUploadRefs?.current?.[h?.id]) {
        quickUploadRefs.current[h.id].value = '';
      }
    }
  };

  const handleQuickRemovePdf = async (h) => {
    if (!h?.pdf_path) return;
    setPdfLoadingId(h?.id);
    try {
      await deletePdfFromStorage(h?.pdf_path);
      const { error: err } = await supabase?.from('cat_herramientas')
        ?.update({ pdf_path: null, updated_at: new Date()?.toISOString() })
        ?.eq('id', h?.id);
      if (err) throw err;
      await fetchData();
    } catch (err) {
      setError('Error al quitar el PDF: ' + (err?.message || ''));
    } finally {
      setPdfLoadingId(null);
    }
  };

  const handleSave = async () => {
    if (!form?.numero_parte || !form?.cliente_id) return;
    setSaving(true);
    setError(null);
    try {
      let herramientaId = editingHerramienta?.id;
      let newPdfPath = editingHerramienta?.pdf_path || null;

      // Handle PDF removal
      if (removePdfOnSave && editingHerramienta?.pdf_path) {
        await deletePdfFromStorage(editingHerramienta?.pdf_path);
        newPdfPath = null;
      }

      if (editingHerramienta) {
        // Upload new PDF if selected (replace old one)
        if (pdfFile) {
          if (editingHerramienta?.pdf_path && !removePdfOnSave) {
            await deletePdfFromStorage(editingHerramienta?.pdf_path);
          }
          newPdfPath = await uploadPdf(herramientaId, pdfFile);
        }

        const { error: err } = await supabase?.from('cat_herramientas')?.update({
          numero_parte: form?.numero_parte,
          descripcion: form?.descripcion || null,
          descripcion_tc: form?.descripcion_tc || null,
          descripcion_rec: form?.descripcion_rec || null,
          cliente_id: form?.cliente_id,
          estado: form?.estado,
          pdf_path: newPdfPath,
          updated_at: new Date()?.toISOString(),
        })?.eq('id', herramientaId);
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase?.from('cat_herramientas')?.insert([{
          numero_parte: form?.numero_parte,
          descripcion: form?.descripcion || null,
          descripcion_tc: form?.descripcion_tc || null,
          descripcion_rec: form?.descripcion_rec || null,
          cliente_id: form?.cliente_id,
          estado: form?.estado,
          pdf_path: null,
        }])?.select('id')?.single();
        if (err) throw err;
        herramientaId = data?.id;

        // Upload PDF after insert (we need the ID for the path)
        if (pdfFile) {
          newPdfPath = await uploadPdf(herramientaId, pdfFile);
          const { error: pdfErr } = await supabase?.from('cat_herramientas')
            ?.update({ pdf_path: newPdfPath })
            ?.eq('id', herramientaId);
          if (pdfErr) throw pdfErr;
        }
      }

      // Sync herramienta_procesos: delete all then re-insert with new order
      const { error: delErr } = await supabase?.from('herramienta_procesos')?.delete()?.eq('herramienta_id', herramientaId);
      if (delErr) throw delErr;

      if (form?.procesos?.length > 0) {
        const rows = form?.procesos?.map((p, idx) => ({
          herramienta_id: herramientaId,
          proceso_id: p?.proceso_id,
          orden: idx + 1,
        }));
        const { error: insErr } = await supabase?.from('herramienta_procesos')?.insert(rows);
        if (insErr) throw insErr;
      }

      setModalOpen(false);
      setPdfFile(null);
      setRemovePdfOnSave(false);
      await fetchData();
    } catch (err) {
      setError(err?.message || 'Error al guardar herramienta');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      // Delete PDF from storage if exists
      const herramienta = herramientas?.find(h => h?.id === id);
      if (herramienta?.pdf_path) {
        await deletePdfFromStorage(herramienta?.pdf_path);
      }
      const { error: err } = await supabase?.from('cat_herramientas')?.delete()?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchData();
    } catch (err) {
      setError(err?.message || 'Error al eliminar herramienta');
    } finally {
      setSaving(false);
    }
  };

  const numeroDuplicado = useMemo(() => {
    return herramientas?.some(h => 
      h?.numero_parte?.toLowerCase()?.trim() === form?.numero_parte?.toLowerCase()?.trim() &&
      h?.id !== editingHerramienta?.id
    );
  }, [form?.numero_parte, herramientas, editingHerramienta]);

  // Current PDF display name in modal
  const currentPdfName = editingHerramienta?.pdf_path
    ? editingHerramienta?.pdf_path?.split('/')?.pop()
    : null;

  return (
    <div>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
          <Icon name="AlertCircle" size={15} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto"><Icon name="X" size={14} /></button>
        </div>
      )}
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Icon name="Search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="Buscar por número de parte o descripción..."
            value={search}
            onChange={e => setSearch(e?.target?.value)}
          />
        </div>
        <select
          className="px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={filterCliente}
          onChange={e => setFilterCliente(e?.target?.value)}
        >
          <option value="">Todos los clientes</option>
          {clientes?.map(c => <option key={c?.id} value={c?.id}>{c?.nombre}</option>)}
        </select>
        <select
          className="px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={filterEstado}
          onChange={e => setFilterEstado(e?.target?.value)}
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </select>
        <Button variant="primary" size="sm" iconName="Plus" iconPosition="left" onClick={openCreate}>
          Agregar Herramienta
        </Button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Número de Parte</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Descripción</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Cliente</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Procesos</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">PDF</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10 text-text-secondary">
                <div className="flex items-center justify-center gap-2">
                  <Icon name="Loader2" size={16} className="animate-spin" />
                  <span>Cargando herramientas...</span>
                </div>
              </td></tr>
            ) : filtered?.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-text-secondary">No se encontraron herramientas</td></tr>
            ) : filtered?.map(h => (
              <React.Fragment key={h?.id}>
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-foreground text-xs">{h?.numero_parte}</td>
                  <td className="px-4 py-3 text-foreground max-w-[200px]">
                    <span className="line-clamp-2 text-sm">{h?.descripcion || '—'}</span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-xs">
                    <span className="max-w-[140px] block truncate">{getClienteNombre(h)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setExpandedRow(expandedRow === h?.id ? null : h?.id)}
                      className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors"
                    >
                      <Icon name="GitBranch" size={13} />
                      <span>{h?.procesos?.length} proceso(s)</span>
                      <Icon name={expandedRow === h?.id ? 'ChevronUp' : 'ChevronDown'} size={12} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {h?.pdf_path ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleViewPdf(h)}
                          disabled={pdfLoadingId === h?.id}
                          className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-50"
                          title="Ver PDF"
                        >
                          {pdfLoadingId === h?.id ? (
                            <Icon name="Loader2" size={12} className="animate-spin" />
                          ) : (
                            <Icon name="FileText" size={12} />
                          )}
                          <span>Ver</span>
                        </button>
                        {
                        // <button
                        //   onClick={() => handleDownloadPdf(h)}
                        //   disabled={pdfLoadingId === h?.id}
                        //   className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-green-50 text-green-700 hover:bg-green-100 transition-colors disabled:opacity-50"
                        //   title="Descargar PDF"
                        // >
                        //   <Icon name="Download" size={12} />
                        //   <span>Descargar</span>
                        // </button>
                        }
                        <button
                          onClick={() => handleQuickRemovePdf(h)}
                          disabled={pdfLoadingId === h?.id}
                          className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50"
                          title="Quitar PDF"
                        >
                          <Icon name="Trash2" size={12} />
                          <span>Quitar</span>
                        </button>
                      </div>
                    ) : (
                      <div>
                        <button
                          onClick={() => quickUploadRefs?.current?.[h?.id]?.click()}
                          disabled={pdfLoadingId === h?.id}
                          className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-orange-50 text-orange-700 hover:bg-orange-100 transition-colors disabled:opacity-50"
                          title="Cargar PDF"
                        >
                          {pdfLoadingId === h?.id ? (
                            <Icon name="Loader2" size={12} className="animate-spin" />
                          ) : (
                            <Icon name="Upload" size={12} />
                          )}
                          <span>Cargar PDF</span>
                        </button>
                        <input
                          ref={el => { if (el) quickUploadRefs.current[h?.id] = el; }}
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={e => handleQuickUploadPdf(h, e?.target?.files?.[0])}
                        />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${h?.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {h?.estado ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(h)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors" title="Editar">
                        <Icon name="Pencil" size={15} />
                      </button>
                      <button onClick={() => setDeleteConfirm(h)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors" title="Eliminar">
                        <Icon name="Trash2" size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
                {expandedRow === h?.id && (
                  <tr className="bg-muted/30">
                    <td colSpan={7} className="px-6 py-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon name="GitBranch" size={14} className="text-primary" />
                        <span className="text-xs font-semibold text-foreground">Ruta de procesos — {h?.numero_parte}</span>
                      </div>
                      {h?.procesos?.length === 0 ? (
                        <p className="text-xs text-text-secondary">Sin procesos asignados</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {h?.procesos?.map((p, idx) => (
                            <div key={p?.proceso_id} className="flex items-center gap-1.5">
                              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-card border border-border rounded-full text-xs text-foreground">
                                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">{idx + 1}</span>
                                {p?.nombre}
                              </div>
                              {idx < h?.procesos?.length - 1 && <Icon name="ArrowRight" size={12} className="text-text-secondary" />}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {herramientas?.length} herramientas</p>
      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
              <h3 className="text-lg font-semibold text-foreground">{editingHerramienta ? 'Editar Herramienta' : 'Nueva Herramienta'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary"><Icon name="X" size={18} /></button>
            </div>
            {error && (
              <div className="mx-6 mt-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
            )}
            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Número de Parte *</label>
                  {/*
                  <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono" value={form?.numero_parte} onChange={e => setForm(f => ({ ...f, numero_parte: e?.target?.value }))} placeholder="Ej. END-8MM-4FL" />
                  */}
                  <input
                  className={`w-full px-3 py-2 text-sm border rounded-md ${
                    numeroDuplicado ? 'border-red-500' : 'border-border'
                  }`}
                  value={form?.numero_parte}
                  onChange={e => setForm(f => ({ ...f, numero_parte: e?.target?.value }))}
                />

                {numeroDuplicado && (
                  <p className="text-xs text-red-600 mt-1">
                    Este número de parte ya existe
                  </p>
                )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Estado</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.estado ? 'activo' : 'inactivo'} onChange={e => setForm(f => ({ ...f, estado: e?.target?.value === 'activo' }))}>
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e?.target?.value }))} placeholder="Descripción de la herramienta" maxLength={50}/>
                <p className="text-xs text-muted-foreground mt-1 text-right">{form?.descripcion?.length || 0}/50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción TC</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.descripcion_tc} onChange={e => setForm(f => ({ ...f, descripcion_tc: e?.target?.value }))} placeholder="Descripción TC de la herramienta" maxLength={50} />
                <p className="text-xs text-muted-foreground mt-1 text-right">{form?.descripcion_tc?.length || 0}/50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción Rec</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.descripcion_rec} onChange={e => setForm(f => ({ ...f, descripcion_rec: e?.target?.value }))} placeholder="Descripción REC de la herramienta" maxLength={50} />
                <p className="text-xs text-muted-foreground mt-1 text-right">{form?.descripcion_rec?.length || 0}/50</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Cliente asignado *</label>
                <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.cliente_id} onChange={e => setForm(f => ({ ...f, cliente_id: e?.target?.value }))}>
                  <option value="">Seleccionar cliente...</option>
                  {clientes?.map(c => <option key={c?.id} value={c?.id}>{c?.nombre}</option>)}
                </select>
              </div>

              {/* PDF Upload Section */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Documento PDF</label>
                {/* Show existing PDF */}
                {editingHerramienta?.pdf_path && !removePdfOnSave && !pdfFile && (
                  <div className="flex items-center gap-2 p-2.5 bg-blue-50 border border-blue-200 rounded-md mb-2">
                    <Icon name="FileText" size={16} className="text-blue-600 flex-shrink-0" />
                    <span className="text-xs text-blue-700 flex-1 truncate">{currentPdfName}</span>
                    <button
                      type="button"
                      onClick={() => setRemovePdfOnSave(true)}
                      className="p-1 rounded hover:bg-blue-100 text-blue-500 hover:text-red-600 transition-colors flex-shrink-0"
                      title="Quitar PDF"
                    >
                      <Icon name="X" size={13} />
                    </button>
                  </div>
                )}
                {/* Show new file selected */}
                {pdfFile && (
                  <div className="flex items-center gap-2 p-2.5 bg-green-50 border border-green-200 rounded-md mb-2">
                    <Icon name="FileText" size={16} className="text-green-600 flex-shrink-0" />
                    <span className="text-xs text-green-700 flex-1 truncate">{pdfFile?.name}</span>
                    <span className="text-xs text-green-500 flex-shrink-0">{(pdfFile?.size / 1024)?.toFixed(0)} KB</span>
                    <button
                      type="button"
                      onClick={() => { setPdfFile(null); if (pdfInputRef?.current) pdfInputRef.current.value = ''; }}
                      className="p-1 rounded hover:bg-green-100 text-green-500 hover:text-red-600 transition-colors flex-shrink-0"
                      title="Quitar selección"
                    >
                      <Icon name="X" size={13} />
                    </button>
                  </div>
                )}
                {/* Upload button */}
                <div
                  className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-border rounded-md cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                  onClick={() => pdfInputRef?.current?.click()}
                >
                  <Icon name="Upload" size={15} className="text-text-secondary" />
                  <span className="text-xs text-text-secondary">
                    {pdfFile ? 'Cambiar PDF' : editingHerramienta?.pdf_path && !removePdfOnSave ? 'Reemplazar PDF' : 'Seleccionar PDF (máx. 20 MB)'}
                  </span>
                </div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={e => {
                    const file = e?.target?.files?.[0];
                    if (!file) return;
                    if (file?.size > 20 * 1024 * 1024) {
                      setError('El archivo PDF no puede superar 20 MB');
                      return;
                    }
                    setPdfFile(file);
                    setRemovePdfOnSave(false);
                  }}
                />
              </div>

              <ProcessOrderManager
                procesos={form?.procesos}
                allProcesos={allProcesos}
                onChange={(updated) => setForm(f => ({ ...f, procesos: updated }))}
              />
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-border flex-shrink-0">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving || pdfUploading}>Cancelar</Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving || pdfUploading || numeroDuplicado}>
                {saving ? 'Guardando...' : editingHerramienta ? 'Guardar Cambios' : 'Crear Herramienta'}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center"><Icon name="Trash2" size={20} className="text-red-600" /></div>
              <div>
                <h3 className="font-semibold text-foreground">Eliminar Herramienta</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">¿Confirmas eliminar <strong>{deleteConfirm?.numero_parte}</strong>?</p>
            {deleteConfirm?.pdf_path && (
              <p className="text-xs text-amber-600 mb-4 flex items-center gap-1.5">
                <Icon name="AlertCircle" size={13} />
                También se eliminará el PDF asociado.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirm(null)} disabled={saving}>Cancelar</Button>
              <Button variant="danger" size="sm" onClick={() => handleDelete(deleteConfirm?.id)} disabled={saving}>
                {saving ? 'Eliminando...' : 'Eliminar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
