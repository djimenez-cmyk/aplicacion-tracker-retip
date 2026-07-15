import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const TIPOS = ['Interno', 'Externo'];
const EMPTY_FORM = { nombre: '', tipo: 'Interno', proveedor: '',responsable: '', descripcion: '', estado: true, documento: false };

export default function CatalogoProcesos() {
  const [roles, setRoles] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProceso, setEditingProceso] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchProcesos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase?.from('cat_procesos')?.select('*,cat_roles(nombre)')?.order('orden', { ascending: true });
      if (err) throw err;
      setProcesos(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar procesos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProcesos(); }, [fetchProcesos]);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        ?.from('cat_roles')
        ?.select('*')
        ?.order('nombre', { ascending: true });
      if (err) throw err;
      setRoles(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar roles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRoles(); }, [fetchRoles]);

  const filtered = useMemo(() => {
    return procesos?.filter(p => {
      const matchSearch = p?.nombre?.toLowerCase()?.includes(search?.toLowerCase()) ||
        p?.descripcion?.toLowerCase()?.includes(search?.toLowerCase());
      const matchTipo = filterTipo ? p?.tipo === filterTipo : true;
      const matchEstado = filterEstado === '' ? true : filterEstado === 'activo' ? p?.estado : !p?.estado;
      return matchSearch && matchTipo && matchEstado;
    });
  }, [procesos, search, filterTipo, filterEstado]);

  const openCreate = () => {
    setEditingProceso(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (proceso) => {
    setEditingProceso(proceso);
    setForm({
      nombre: proceso?.nombre || '',
      tipo: proceso?.tipo || 'Interno',
      proveedor: proceso?.proveedor || '',
      descripcion: proceso?.descripcion || '',
      responsable: proceso?.rol_id || '',
      estado: proceso?.estado ?? true,
      documento: proceso?.documento ?? false,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.nombre) return;
    setSaving(true);
    setError(null);
    try {
      if (editingProceso) {
        const payload = {
          nombre: form?.nombre,
          tipo: form?.tipo,
          proveedor: form?.tipo === 'Externo' ? (form?.proveedor || null) : null,
          descripcion: form?.descripcion || null,
          estado: form?.estado,
          rol_id: form?.responsable == "" ? null : form?.responsable,
          documento: form?.documento ?? false,
          updated_at: new Date()?.toISOString(),
        };
        const { error: err } = await supabase?.from('cat_procesos')?.update(payload)?.eq('id', editingProceso?.id);
        if (err) throw err;
      } else {
        const maxOrden = procesos?.reduce((max, p) => Math.max(max, p?.orden || 0), 0);
        const payload = {
          nombre: form?.nombre,
          tipo: form?.tipo,
          proveedor: form?.tipo === 'Externo' ? (form?.proveedor || null) : null,
          descripcion: form?.descripcion || null,
          estado: form?.estado,
          rol_id: form?.responsable == "" ? null : form?.responsable,
          orden: maxOrden + 1,
          documento: form?.documento ?? false,
        };
        const { error: err } = await supabase?.from('cat_procesos')?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchProcesos();
    } catch (err) {
      setError(err?.message || 'Error al guardar proceso');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase?.from('cat_procesos')?.delete()?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchProcesos();
    } catch (err) {
      setError(err?.message || 'Error al eliminar proceso');
    } finally {
      setSaving(false);
    }
  };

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
            placeholder="Buscar proceso..."
            value={search}
            onChange={e => setSearch(e?.target?.value)}
          />
        </div>
        <select
          className="px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={filterTipo}
          onChange={e => setFilterTipo(e?.target?.value)}
        >
          <option value="">Todos los tipos</option>
          {TIPOS?.map(t => <option key={t} value={t}>{t}</option>)}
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
          Agregar Proceso
        </Button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary w-12">#</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Nombre del Proceso</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Tipo</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Proveedor</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Descripción</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Responsable de Operación</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Documento</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-secondary">
                <div className="flex items-center justify-center gap-2">
                  <Icon name="Loader2" size={16} className="animate-spin" />
                  <span>Cargando procesos...</span>
                </div>
              </td></tr>
            ) : filtered?.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-secondary">No se encontraron procesos</td></tr>
            ) : filtered?.map(proceso => (
              <tr key={proceso?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 text-text-secondary font-mono text-xs">{proceso?.orden}</td>
                <td className="px-4 py-3 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon name="GitBranch" size={13} className="text-primary" />
                    </div>
                    {proceso?.nombre}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${proceso?.tipo === 'Interno' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                    {proceso?.tipo}
                  </span>
                </td>
                <td className="px-4 py-3 text-text-secondary text-xs">{proceso?.proveedor || <span className="text-text-secondary/50">—</span>}</td>
                <td className="px-4 py-3 text-text-secondary text-xs max-w-[240px]">
                  <span className="line-clamp-2">{proceso?.descripcion}</span>
                </td>
                <td className="px-4 py-3 text-text-secondary text-xs max-w-[240px]">
                  <span className="line-clamp-2">{proceso?.cat_roles?.nombre}</span>
                </td>
                <td className="px-4 py-3">
                  {proceso?.documento ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                      <Icon name="FileText" size={11} />
                      Sí
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">No</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${proceso?.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {proceso?.estado ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(proceso)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors" title="Editar">
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button onClick={() => setDeleteConfirm(proceso)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors" title="Eliminar">
                      <Icon name="Trash2" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {procesos?.length} procesos</p>
      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-lg mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-foreground">{editingProceso ? 'Editar Proceso' : 'Nuevo Proceso'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary"><Icon name="X" size={18} /></button>
            </div>
            {error && (
              <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nombre del proceso *</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.nombre} onChange={e => setForm(f => ({ ...f, nombre: e?.target?.value }))} placeholder="Ej. Afilado Total" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Tipo</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.tipo} onChange={e => setForm(f => ({ ...f, tipo: e?.target?.value }))}>
                    {TIPOS?.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Estado</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.estado ? 'activo' : 'inactivo'} onChange={e => setForm(f => ({ ...f, estado: e?.target?.value === 'activo' }))}>
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
              {form?.tipo === 'Externo' && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Proveedor</label>
                  <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.proveedor} onChange={e => setForm(f => ({ ...f, proveedor: e?.target?.value }))} placeholder="Nombre del proveedor externo" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción</label>
                <textarea rows={3} className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none" value={form?.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e?.target?.value }))} placeholder="Descripción del proceso..." />
              </div>
              <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Responsable de Operación</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.responsable ?? ""} onChange={e => setForm(f => ({ ...f, responsable: e?.target?.value }))}>
                  <option value="" disabled hidden> Selecciona un rol </option>
                  {roles?.filter(u => u?.activo)?.map(r => (
                    <option key={r?.id} value={r?.id}>
                      {r?.nombre}
                    </option>
                  ))}
                  </select>          
              </div>
              <div className="flex items-center gap-3 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form?.documento ?? false}
                    onChange={e => setForm(f => ({ ...f, documento: e?.target?.checked }))}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary/40 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Icon name="FileText" size={14} className="text-indigo-600" />
                    Requiere documento
                  </span>
                </label>
                <span className="text-xs text-text-secondary">(Habilita subida de PDF/imágenes en interfaz de operador)</span>
              </div>
              
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancelar</Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : editingProceso ? 'Guardar Cambios' : 'Crear Proceso'}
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
                <h3 className="font-semibold text-foreground">Eliminar Proceso</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">¿Confirmas eliminar <strong>{deleteConfirm?.nombre}</strong>?</p>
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
