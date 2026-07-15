import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Icon from 'components/AppIcon';
import Button from 'components/ui/Button';
import { supabase } from 'lib/supabase';

const ROLES = ['Administrador', 'Operador', 'Inspector', 'Supervisor', 'Ventas'];
const EMPTY_FORM = { nombre: '', email: '', rol: '', estado: true, telefono: '', fecha_alta: '' };

export default function CatalogoUsuarios() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterRol, setFilterRol] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase?.from('cat_usuarios')?.select('*,cat_roles(*)')?.order('created_at', { ascending: true });
      if (err) throw err;
      setUsers(data || []);
    } catch (err) {
      setError(err?.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        ?.from('cat_roles')
        ?.select('*')
        ?.order('nombre', { ascending: true })
        ?.eq('activo', true);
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
    return users?.filter(u => {
      const matchSearch = u?.nombre?.toLowerCase()?.includes(search?.toLowerCase()) ||
        u?.email?.toLowerCase()?.includes(search?.toLowerCase());
      const matchRol = filterRol ? u?.rol_id === filterRol : true;
      const matchEstado = filterEstado === '' ? true : filterEstado === 'activo' ? u?.estado : !u?.estado;
      return matchSearch && matchRol && matchEstado;
    });
  }, [users, search, filterRol, filterEstado]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({ ...EMPTY_FORM, fecha_alta: new Date()?.toISOString()?.split('T')?.[0] });
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      nombre: user?.nombre || '',
      email: user?.email || '',
      rol: user?.rol_id || null,
      estado: user?.estado ?? true,
      telefono: user?.telefono || '',
      fecha_alta: user?.fecha_alta || '',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form?.nombre || !form?.email) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        nombre: form?.nombre,
        email: form?.email,
        rol_id: form?.rol == "" ? null : form?.rol,
        estado: form?.estado,
        telefono: form?.telefono || null,
        fecha_alta: form?.fecha_alta || new Date()?.toISOString()?.split('T')?.[0],
      };
      if (editingUser) {
        const { error: err } = await supabase?.from('cat_usuarios')?.update({ ...payload, updated_at: new Date()?.toISOString() })?.eq('id', editingUser?.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase?.from('cat_usuarios')?.insert([payload]);
        if (err) throw err;
      }
      setModalOpen(false);
      await fetchUsers();
    } catch (err) {
      setError(err?.message || 'Error al guardar usuario');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    setError(null);
    try {
      const { error: err } = await supabase?.from('cat_usuarios')?.delete()?.eq('id', id);
      if (err) throw err;
      setDeleteConfirm(null);
      await fetchUsers();
    } catch (err) {
      setError(err?.message || 'Error al eliminar usuario');
    } finally {
      setSaving(false);
    }
  };

  const formatFecha = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr + 'T00:00:00')?.toLocaleDateString('es-MX');
    } catch { return dateStr; }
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
            placeholder="Buscar por nombre o email..."
            value={search}
            onChange={e => setSearch(e?.target?.value)}
          />
        </div>
        <select
          className="px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={filterRol}
          onChange={e => setFilterRol(e?.target?.value)}
        >
          <option value="">Todos los roles</option>
          {roles.map(r => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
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
        <Button variant="primary" size="sm" iconName="UserPlus" iconPosition="left" onClick={openCreate}>
          Agregar Usuario
        </Button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Nombre</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Email</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Rol</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Teléfono</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Estado</th>
              <th className="text-left px-4 py-3 font-medium text-text-secondary">Fecha Alta</th>
              <th className="text-right px-4 py-3 font-medium text-text-secondary">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10 text-text-secondary">
                <div className="flex items-center justify-center gap-2">
                  <Icon name="Loader2" size={16} className="animate-spin" />
                  <span>Cargando usuarios...</span>
                </div>
              </td></tr>
            ) : filtered?.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-text-secondary">No se encontraron usuarios</td></tr>
            ) : filtered?.map(user => (
              <tr key={user?.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                      {user?.nombre?.split(' ')?.map(n => n?.[0])?.join('')?.slice(0, 2)}
                    </div>
                    {user?.nombre}
                  </div>
                </td>
                <td className="px-4 py-3 text-text-secondary">{user?.email}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">{user?.cat_roles?.nombre}</span>
                </td>
                <td className="px-4 py-3 text-text-secondary">{user?.telefono || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${user?.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {user?.estado ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-text-secondary">{formatFecha(user?.fecha_alta)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(user)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-primary transition-colors" title="Editar">
                      <Icon name="Pencil" size={15} />
                    </button>
                    <button onClick={() => setDeleteConfirm(user)} className="p-1.5 rounded hover:bg-muted text-text-secondary hover:text-red-600 transition-colors" title="Eliminar">
                      <Icon name="Trash2" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-2">{filtered?.length} de {users?.length} usuarios</p>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-foreground">{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded hover:bg-muted text-text-secondary"><Icon name="X" size={18} /></button>
            </div>
            {error && (
              <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nombre completo *</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.nombre} onChange={e => setForm(f => ({ ...f, nombre: e?.target?.value }))} placeholder="Ej. Juan Pérez" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Email *</label>
                <input type="email" className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.email} onChange={e => setForm(f => ({ ...f, email: e?.target?.value }))} placeholder="usuario@empresa.com" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Rol</label>
                  <select className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.rol ?? ""} onChange={e => setForm(f => ({ ...f, rol: e?.target?.value }))}>
                  <option value="" disabled hidden>
                    Selecciona un rol
                  </option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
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
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Teléfono</label>
                <input className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" value={form?.telefono} onChange={e => setForm(f => ({ ...f, telefono: e?.target?.value }))} placeholder="664-000-0000" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancelar</Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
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
                <h3 className="font-semibold text-foreground">Eliminar Usuario</h3>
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
