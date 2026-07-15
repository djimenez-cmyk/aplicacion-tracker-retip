import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const EMPTY_FORM = { clave: '', descripcion: '', activo: true };

export default function CatalogoCausaScrap() {
  const [causas, setCausas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterActivo, setFilterActivo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCausa, setEditingCausa] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchCausas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        ?.from('cat_causa_scrap')
        ?.select('*')
        ?.order('orden', { ascending: true });
      if (err) throw err;
      setCausas(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar causas de scrap');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCausas(); }, [fetchCausas]);

  const filtered = useMemo(() => {
    return causas?.filter(c => {
      const matchSearch =
        c?.clave?.toLowerCase()?.includes(search?.toLowerCase()) ||
        c?.descripcion?.toLowerCase()?.includes(search?.toLowerCase());
      const matchActivo =
        filterActivo === '' ? true :
        filterActivo === 'activo' ? c?.activo : !c?.activo;
      return matchSearch && matchActivo;
    });
  }, [causas, search, filterActivo]);

  const openCreate = () => {
    setEditingCausa(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (causa) => {
    setEditingCausa(causa);
    setForm({
      clave: causa?.clave || '',
      descripcion: causa?.descripcion || '',
      activo: causa?.activo ?? true,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.clave?.trim() || !form?.descripcion?.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (editingCausa) {
        const payload = {
          clave: form?.clave?.trim(),
          descripcion: form?.descripcion?.trim(),
          activo: form?.activo,
          updated_at: new Date()?.toISOString(),
        };
        const { error: err } = await supabase
          ?.from('cat_causa_scrap')
          ?.update(payload)
          ?.eq('id', editingCausa?.id);
        if (err) throw err;
      } else {
        const maxOrden = causas?.reduce((max, c) => Math.max(max, c?.orden || 0), 0);
        const payload = {
          clave: form?.clave?.trim(),
          descripcion: form?.descripcion?.trim(),
          activo: form?.activo,
          orden: maxOrden + 1,
        };
        const { error: err } = await supabase
          ?.from('cat_causa_scrap')
          ?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchCausas();
    } catch (err) {
      setError(err?.message || 'Error al guardar causa de scrap');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase
        ?.from('cat_causa_scrap')
        ?.delete()
        ?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchCausas();
    } catch (err) {
      setError(err?.message || 'Error al eliminar causa de scrap');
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
          Agregar Causa
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary w-12">#</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Clave</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Descripción</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-secondary">
                  <div className="flex items-center justify-center gap-2">
                    <Icon name="Loader2" size={16} className="animate-spin" />
                    <span>Cargando causas de scrap...</span>
                  </div>
                </td>
              </tr>
            ) : filtered?.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-secondary">
                  No se encontraron causas de scrap
                </td>
              </tr>
            ) : filtered?.map(causa => (
              <tr key={causa?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 text-text-secondary font-mono text-xs">{causa?.orden}</td>
                <td className="px-4 py-3 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-orange-100 flex items-center justify-center flex-shrink-0">
                      <Icon name="AlertTriangle" size={13} className="text-orange-600" />
                    </div>
                    <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{causa?.clave}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-foreground">{causa?.descripcion}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${causa?.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {causa?.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => openEdit(causa)}
                      className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors"
                      title="Editar"
                    >
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(causa)}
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
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {causas?.length} causas de scrap</p>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-foreground">
                {editingCausa ? 'Editar Causa de Scrap' : 'Nueva Causa de Scrap'}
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
                <label className="block text-sm font-medium text-foreground mb-1">Clave *</label>
                <input
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  value={form?.clave}
                  onChange={e => setForm(f => ({ ...f, clave: e?.target?.value }))}
                  placeholder="Ej. dimension"
                  disabled={!!editingCausa}
                />
                {editingCausa && (
                  <p className="text-xs text-text-secondary mt-1">La clave no puede modificarse una vez creada.</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Descripción *</label>
                <input
                  className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form?.descripcion}
                  onChange={e => setForm(f => ({ ...f, descripcion: e?.target?.value }))}
                  placeholder="Ej. Fuera de dimensión"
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
                disabled={saving || !form?.clave?.trim() || !form?.descripcion?.trim()}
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
                <h3 className="font-semibold text-foreground">Eliminar Causa de Scrap</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">
              ¿Confirmas que deseas eliminar la causa{' '}
              <span className="font-semibold">"{deleteConfirm?.descripcion}"</span>?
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
