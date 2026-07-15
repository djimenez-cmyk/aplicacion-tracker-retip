import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const EMPTY_FORM = { usuario_id: '', proceso_id: '', descripcion: '', activo: true };

export default function CatalogoPermisosEspeciales() {
  const [permisos, setPermisos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterActivo, setFilterActivo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPermiso, setEditingPermiso] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchCatalogos = useCallback(async () => {
    try {
      const [usrsResult, procsResult] = await Promise.all([
        supabase?.from('cat_usuarios')?.select('id, nombre, email')?.eq('estado', true)?.order('nombre'),
        supabase?.from('cat_procesos')?.select('id, nombre, tipo')?.eq('estado', true)?.order('nombre'),
      ]);
      setUsuarios(usrsResult?.data || []);
      setProcesos(procsResult?.data || []);
    } catch (err) {
      // silently fail for dropdowns
    }
  }, []);

  const fetchPermisos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        ?.from('cat_permisos_especiales')
        ?.select('*, cat_usuarios(id, nombre, email), cat_procesos(id, nombre, tipo)')
        ?.order('created_at', { ascending: false });
      if (err) throw err;
      setPermisos(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar permisos especiales');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogos();
    fetchPermisos();
  }, [fetchCatalogos, fetchPermisos]);

  const filtered = useMemo(() => {
    return permisos?.filter(p => {
      const usuarioNombre = p?.cat_usuarios?.nombre?.toLowerCase() || '';
      const procesoNombre = p?.cat_procesos?.nombre?.toLowerCase() || '';
      const desc = p?.descripcion?.toLowerCase() || '';
      const q = search?.toLowerCase();
      const matchSearch = usuarioNombre?.includes(q) || procesoNombre?.includes(q) || desc?.includes(q);
      const matchActivo = filterActivo === '' ? true : filterActivo === 'activo' ? p?.activo : !p?.activo;
      return matchSearch && matchActivo;
    });
  }, [permisos, search, filterActivo]);

  const openCreate = () => {
    setEditingPermiso(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (permiso) => {
    setEditingPermiso(permiso);
    setForm({
      usuario_id: permiso?.usuario_id || '',
      proceso_id: permiso?.proceso_id || '',
      descripcion: permiso?.descripcion || '',
      activo: permiso?.activo ?? true,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.usuario_id || !form?.proceso_id) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        usuario_id: form?.usuario_id,
        proceso_id: form?.proceso_id,
        descripcion: form?.descripcion || null,
        activo: form?.activo,
      };
      if (editingPermiso) {
        const { error: err } = await supabase
          ?.from('cat_permisos_especiales')
          ?.update({ ...payload, updated_at: new Date()?.toISOString() })
          ?.eq('id', editingPermiso?.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase?.from('cat_permisos_especiales')?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchPermisos();
    } catch (err) {
      setError(err?.message || 'Error al guardar permiso especial');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase?.from('cat_permisos_especiales')?.delete()?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchPermisos();
    } catch (err) {
      setError(err?.message || 'Error al eliminar permiso especial');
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
            placeholder="Buscar por usuario, proceso o descripción..."
            value={search}
            onChange={e => setSearch(e?.target?.value)}
          />
        </div>
        <select
          className="px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={filterActivo}
          onChange={e => setFilterActivo(e?.target?.value)}
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </select>
        <Button variant="primary" size="sm" iconName="ShieldPlus" iconPosition="left" onClick={openCreate}>
          Agregar Permiso
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Usuario</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Proceso</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Tipo Proceso</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Descripción</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-secondary">
                  <div className="flex items-center justify-center gap-2">
                    <Icon name="Loader2" size={16} className="animate-spin" />
                    <span>Cargando permisos especiales...</span>
                  </div>
                </td>
              </tr>
            ) : filtered?.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-secondary">
                  <div className="flex flex-col items-center gap-2">
                    <Icon name="ShieldOff" size={24} className="text-text-secondary/40" />
                    <span>No se encontraron permisos especiales</span>
                  </div>
                </td>
              </tr>
            ) : filtered?.map(permiso => (
              <tr key={permiso?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
                      {permiso?.cat_usuarios?.nombre?.split(' ')?.map(n => n?.[0])?.join('')?.slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">{permiso?.cat_usuarios?.nombre}</p>
                      <p className="text-xs text-text-secondary">{permiso?.cat_usuarios?.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Icon name="GitBranch" size={13} className="text-amber-700" />
                    </div>
                    <span className="font-medium text-foreground">{permiso?.cat_procesos?.nombre}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${permiso?.cat_procesos?.tipo === 'Interno' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                    {permiso?.cat_procesos?.tipo || '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-text-secondary text-xs max-w-[220px]">
                  <span className="line-clamp-2">{permiso?.descripcion || <span className="text-text-secondary/40">—</span>}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${permiso?.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {permiso?.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(permiso)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors" title="Editar">
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button onClick={() => setDeleteConfirm(permiso)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors" title="Eliminar">
                      <Icon name="Trash2" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {permisos?.length} permisos especiales</p>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4 border border-border">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Icon name="ShieldPlus" size={16} className="text-primary" />
                <h3 className="font-semibold text-foreground">
                  {editingPermiso ? 'Editar Permiso Especial' : 'Nuevo Permiso Especial'}
                </h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary transition-colors">
                <Icon name="X" size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                  <Icon name="AlertCircle" size={14} />
                  <span>{error}</span>
                </div>
              )}
              {/* Usuario */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Usuario <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.usuario_id}
                  onChange={e => setForm(f => ({ ...f, usuario_id: e?.target?.value }))}
                >
                  <option value="">Seleccionar usuario...</option>
                  {usuarios?.map(u => (
                    <option key={u?.id} value={u?.id}>{u?.nombre} — {u?.email}</option>
                  ))}
                </select>
              </div>
              {/* Proceso */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Proceso <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.proceso_id}
                  onChange={e => setForm(f => ({ ...f, proceso_id: e?.target?.value }))}
                >
                  <option value="">Seleccionar proceso...</option>
                  {procesos?.map(p => (
                    <option key={p?.id} value={p?.id}>{p?.nombre} ({p?.tipo})</option>
                  ))}
                </select>
              </div>
              {/* Descripción */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Descripción / Motivo</label>
                <textarea
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  rows={3}
                  placeholder="Descripción del permiso especial..."
                  value={form?.descripcion}
                  onChange={e => setForm(f => ({ ...f, descripcion: e?.target?.value }))}
                />
              </div>
              {/* Estado */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Estado</label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.activo ? 'activo' : 'inactivo'}
                  onChange={e => setForm(f => ({ ...f, activo: !f?.activo }))}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
              {/* Estado 
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-foreground">Estado</label>

                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, activo: !f?.activo }))}
                  className={`relative inline-flex h-4 w-6 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                    form?.activo ? 'bg-primary' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-2 w-4 transform rounded-full bg-white shadow-md transition-transform duration-300 ${
                      form?.activo ? 'translate-x-8' : 'translate-x-1'
                    }`}
                  />
                </button>

                <span className="text-sm text-text-secondary">
                  {form?.activo ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              */}
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-border">
              <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                disabled={saving || !form?.usuario_id || !form?.proceso_id}
                iconName={saving ? 'Loader2' : 'Save'}
                iconPosition="left"
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-sm mx-4 border border-border">
            <div className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <Icon name="Trash2" size={18} className="text-red-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Eliminar Permiso</h3>
                  <p className="text-sm text-text-secondary">Esta acción no se puede deshacer</p>
                </div>
              </div>
              <p className="text-sm text-text-secondary mb-4">
                ¿Deseas eliminar el permiso de <strong className="text-foreground">{deleteConfirm?.cat_usuarios?.nombre}</strong> para el proceso <strong className="text-foreground">{deleteConfirm?.cat_procesos?.nombre}</strong>?
              </p>
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(deleteConfirm?.id)}
                  disabled={saving}
                  iconName={saving ? 'Loader2' : 'Trash2'}
                  iconPosition="left"
                >
                  {saving ? 'Eliminando...' : 'Eliminar'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
