import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const EMPTY_FORM = { nombre: '', rfc: '', contacto: '', email: '', telefono: '',responsable: '', estado: true, ciudad: '' };

export default function CatalogoClientes() {
  const [clientes, setClientes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);


  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase?.from('cat_usuarios')?.select('*')?.order('nombre', { ascending: true });
      if (err) throw err;
      setUsers(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const fetchClientes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase?.from('cat_clientes')?.select('*,cat_usuarios(*)')?.order('created_at', { ascending: true });
      if (err) throw err;
      setClientes(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar clientes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchClientes(); }, [fetchClientes]);

  const filtered = useMemo(() => {
    return clientes?.filter(c => {
      const matchSearch = c?.nombre?.toLowerCase()?.includes(search?.toLowerCase()) ||
        c?.rfc?.toLowerCase()?.includes(search?.toLowerCase()) ||
        c?.contacto?.toLowerCase()?.includes(search?.toLowerCase());
      const matchEstado = filterEstado === '' ? true : filterEstado === 'activo' ? c?.estado : !c?.estado;
      return matchSearch && matchEstado;
    });
  }, [clientes, search, filterEstado]);

  const openCreate = () => {
    setEditingCliente(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (cliente) => {
    setEditingCliente(cliente);
    setForm({
      nombre: cliente?.nombre || '',
      rfc: cliente?.rfc || '',
      contacto: cliente?.contacto || '',
      email: cliente?.email || '',
      responsable: cliente?.cat_usuarios?.id,
      telefono: cliente?.telefono || '',
      estado: cliente?.estado ?? true,
      ciudad: cliente?.ciudad || '',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.nombre || !form?.rfc) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        nombre: form?.nombre,
        rfc: form?.rfc,
        contacto: form?.contacto || null,
        email: form?.email || null,
        telefono: form?.telefono || null,
        usuario_id: form?.responsable || null,
        estado: form?.estado,
        ciudad: form?.ciudad || null,
      };
      if (editingCliente) {
        const { error: err } = await supabase?.from('cat_clientes')?.update({ ...payload, updated_at: new Date()?.toISOString() })?.eq('id', editingCliente?.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase?.from('cat_clientes')?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchClientes();
    } catch (err) {
      setError(err?.message || 'Error al guardar cliente');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase?.from('cat_clientes')?.delete()?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchClientes();
    } catch (err) {
      setError(err?.message || 'Error al eliminar cliente');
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
            placeholder="Buscar por nombre, RFC o contacto..."
            value={search}
            onChange={e => setSearch(e?.target?.value)}
          />
        </div>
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
          Agregar Cliente
        </Button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">RFC</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Contacto</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Email</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Teléfono</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Responsable Comercial</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Ciudad</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-secondary">
                <div className="flex items-center justify-center gap-2">
                  <Icon name="Loader2" size={16} className="animate-spin" />
                  <span>Cargando clientes...</span>
                </div>
              </td></tr>
            ) : filtered?.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-secondary">No se encontraron clientes</td></tr>
            ) : filtered?.map(cliente => (
              <tr key={cliente?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-xs flex-shrink-0">
                      {cliente?.nombre?.charAt(0)}
                    </div>
                    <span className="max-w-[180px] truncate">{cliente?.nombre}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-text-secondary font-mono text-xs">{cliente?.rfc}</td>
                <td className="px-4 py-3 text-text-secondary">{cliente?.contacto || '—'}</td>
                <td className="px-4 py-3 text-text-secondary">{cliente?.email || '—'}</td>
                <td className="px-4 py-3 text-text-secondary">{cliente?.telefono || '—'}</td>
                <td className="px-4 py-3 text-text-secondary">{cliente?.cat_usuarios?.nombre || '-'}</td>
                <td className="px-4 py-3 text-text-secondary">{cliente?.ciudad || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${cliente?.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {cliente?.estado ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(cliente)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors" title="Editar">
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button onClick={() => setDeleteConfirm(cliente)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors" title="Eliminar">
                      <Icon name="Trash2" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {clientes?.length} clientes</p>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-lg mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-foreground">{editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary"><Icon name="X" size={18} /></button>
            </div>
            {error && (
              <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nombre de la empresa *</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.nombre} onChange={e => setForm(f => ({ ...f, nombre: e?.target?.value }))} placeholder="Ej. Empresa S.A. de C.V." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">RFC *</label>
                  <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono" value={form?.rfc} onChange={e => setForm(f => ({ ...f, rfc: e?.target?.value }))} placeholder="EMP-000000-AB1" />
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
                <label className="block text-sm font-medium text-foreground mb-1">Nombre del contacto</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.contacto} onChange={e => setForm(f => ({ ...f, contacto: e?.target?.value }))} placeholder="Ej. Ing. Juan Pérez" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                  <input type="email" className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.email} onChange={e => setForm(f => ({ ...f, email: e?.target?.value }))} placeholder="contacto@empresa.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Teléfono</label>
                  <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.telefono} onChange={e => setForm(f => ({ ...f, telefono: e?.target?.value }))} placeholder="664-000-0000" />
                </div>
              </div>
              <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Responsable Comercial</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.responsable ?? ""} onChange={e => setForm(f => ({ ...f, responsable: e?.target?.value }))}>
                  <option value="" disabled hidden>
                    Selecciona un usuario
                  </option>
                  {users.filter(u => u.estado).map(r => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
                  </select>          
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Ciudad</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.ciudad} onChange={e => setForm(f => ({ ...f, ciudad: e?.target?.value }))} placeholder="Ej. Tijuana, B.C." />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancelar</Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : editingCliente ? 'Guardar Cambios' : 'Crear Cliente'}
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
                <h3 className="font-semibold text-foreground">Eliminar Cliente</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">¿Confirmas eliminar a <strong>{deleteConfirm?.nombre}</strong>?</p>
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
