import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const EMPTY_FORM = { nombre: '', activo: true };

export default function CatalogoRoles() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterActivo, setFilterActivo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRol, setEditingRol] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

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
    return roles?.filter(c => {
      const matchSearch =
        c?.nombre?.toLowerCase()?.includes(search?.toLowerCase());
      const matchActivo =
        filterActivo === '' ? true :
        filterActivo === 'activo' ? c?.activo : !c?.activo;
      return matchSearch && matchActivo;
    });
  }, [roles, search, filterActivo]);

  const openCreate = () => {
    setEditingRol(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (rol) => {
    setEditingRol(rol);
    setForm({
      nombre: rol?.nombre || '',
      activo: rol?.activo ?? true,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.nombre?.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (editingRol) {
        const payload = {
          nombre: form?.nombre?.trim(),
          activo: form?.activo,
        };
        const { error: err } = await supabase
          ?.from('cat_roles')
          ?.update(payload)
          ?.eq('id', editingRol?.id);
        if (err) throw err;
      } else {
        const payload = {
          nombre: form?.nombre?.trim(),
          activo: form?.activo,
        };
        const { error: err } = await supabase
          ?.from('cat_roles')
          ?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchRoles();
    } catch (err) {
      setError(err?.message || 'Error al guardar rol');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase
        ?.from('cat_roles')
        ?.delete()
        ?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchRoles();
    } catch (err) {
      setError(err?.message || 'Error al eliminar rol');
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
          <button onClick={() => setError(null)} className="ml-auto">
            <Icon name="X" size={14} />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Icon name="Search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            placeholder="Buscar por clave o descripción..."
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
        <Button variant="primary" size="sm" iconName="Plus" iconPosition="left" onClick={openCreate}>
          Agregar Rol
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary w-12">#</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary text-center">Nombre</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary text-center">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-secondary">
                  <div className="flex items-center justify-center gap-2">
                    <Icon name="Loader2" size={16} className="animate-spin" />
                    <span>Cargando roles...</span>
                  </div>
                </td>
              </tr>
            ) : filtered?.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-secondary">
                  No se encontraron roles
                </td>
              </tr>
            ) : filtered?.map((rol, index) => (
              <tr key={rol?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 text-text-secondary font-mono text-xs">{index + 1}</td>
                <td className="px-4 py-3 text-foreground text-center">{rol?.nombre}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${rol?.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {rol?.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => openEdit(rol)}
                      className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors"
                      title="Editar"
                    >
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(rol)}
                      className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors"
                      title="Eliminar"
                    >
                      <Icon name="Trash2" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {roles?.length} roles</p>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-foreground">
                {editingRol ? 'Editar Rol' : 'Nuevo Rol'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary">
                <Icon name="X" size={18} />
              </button>
            </div>
            {error && (
              <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nombre *</label>
                <input
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e?.target?.value }))}
                  placeholder="Ej. operador"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Estado</label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.activo ? 'activo' : 'inactivo'}
                  onChange={e => setForm(f => ({ ...f, activo: e?.target?.value === 'activo' }))}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                disabled={saving || !form?.nombre?.trim()}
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
          <div className="bg-card rounded-xl shadow-xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Icon name="Trash2" size={18} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Eliminar Rol</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">
              ¿Confirmas que deseas eliminar el rol {' '}
              <span className="font-semibold">"{deleteConfirm?.nombre}"</span>?
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirm(null)} disabled={saving}>
                Cancelar
              </Button>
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
      )}
    </div>
  );
}
