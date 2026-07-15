import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from 'components/AppIcon';
import { useAuth } from '../../contexts/AuthContext';

const navGroups = [
  {
    group: 'Pedidos',
    icon: 'ClipboardList',
    items: [
      { label: 'Recepción de Pedidos', path: '/order-reception', icon: 'PackageOpen', allowedRolls: []},
    ],
    allowedRolls: []
  },
  {
    group: 'Producción',
    icon: 'Factory',
    items: [
      { label: 'Gestión de Lotes', path: '/lot-management', icon: 'Layers', allowedRolls: []},
      { label: 'Interfaz Operador', path: '/operator-mobile-interface', icon: 'Smartphone',allowedRolls: []},
      { label: 'Procesos Externos', path: '/external-processes', icon: 'ArrowLeftRight',allowedRolls: []},
      //{ label: 'Inspección de Calidad', path: '/quality-inspection', icon: 'ShieldCheck' },
    ],
    allowedRolls: []
  },
  {
    group: 'Monitoreo',
    icon: 'BarChart2',
    items: [
      { label: 'Dashboard de Producción', path: '/production-dashboard', icon: 'LayoutDashboard',allowedRolls: [] },
      { label: 'Historial de Lotes Completos', path: '/historial-lotes-completos', icon: 'CheckCircle2',allowedRolls: ["Comercial","Direccion"] },
      { label: 'Portal de Ventas', path: '/sales-status-portal', icon: 'TrendingUp',allowedRolls: [] },
      { label: 'Matriz de Procesos', path: '/lot-matrix-view', icon: 'LayoutGrid',allowedRolls: [] },
      { label: 'Lotes Ejecución', path: '/lotes-ejecucion', icon: 'ClipboardList', allowedRolls: [] },
    ],
    allowedRolls: []
  },
  {
    group: 'Catálogos',
    icon: 'BookOpen',
    items: [
      { label: 'Catálogo Roles', path: '/catalogos?tab=roles', icon: 'Users',allowedRolls: [] },
      { label: 'Catálogo Usuarios', path: '/catalogos?tab=usuarios', icon: 'Users',allowedRolls: [] },
      { label: 'Catálogo Clientes', path: '/catalogos?tab=clientes', icon: 'Building2',allowedRolls: [] },
      { label: 'Catálogo Procesos', path: '/catalogos?tab=procesos', icon: 'GitBranch',allowedRolls: [] },
      { label: 'Catálogo Herramientas', path: '/catalogos?tab=herramientas', icon: 'Wrench',allowedRolls: [] },
    ],
    allowedRolls:["Comercial","Direccion"],
  },
];

export default function TopNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user, userProfile} = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownRefs = useRef({});

  const isGroupActive = (group) =>
    group?.items?.some((item) => location?.pathname === item?.path?.split('?')?.[0]);

  const isItemActive = (path) => {
    const [itemPath, itemQuery] = path?.split('?');
    if (!itemQuery) return location?.pathname === itemPath;
    const itemParams = new URLSearchParams(itemQuery);
    const locationParams = new URLSearchParams(location?.search);
    return location?.pathname === itemPath && itemParams?.get('tab') === locationParams?.get('tab');
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (activeDropdown !== null) {
        const ref = dropdownRefs?.current?.[activeDropdown];
        if (ref && !ref?.contains(e?.target)) {
          setActiveDropdown(null);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeDropdown]);

  useEffect(() => {
    setMobileOpen(false);
    setActiveDropdown(null);
  }, [location?.pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleGroupClick = (groupName) => {
    setActiveDropdown(activeDropdown === groupName ? null : groupName);
  };

  const handleKeyDown = (e, groupName) => {
    if (e?.key === 'Enter' || e?.key === ' ') {
      e?.preventDefault();
      handleGroupClick(groupName);
    }
    if (e?.key === 'Escape') {
      setActiveDropdown(null);
    }
  };

  return (
    <>
      {/* Main Navigation Header */}
      <header className="nav-header" role="banner">
        <div className="flex items-center w-full h-full">
          {/* Logo */}
          <Link
            to="/production-dashboard"
            className="nav-logo-container flex-shrink-0"
            aria-label="ManuTrace - Ir al inicio"
          >
            <div className="nav-logo text-orange-500">
              <Icon name="Cog" size={20} color="currentColor" strokeWidth={2} />
            </div>
            <span className="nav-logo-text hidden sm:block">Neuronize Tracker Retip</span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-1 ml-4 h-full"
            aria-label="Navegación principal"
          >
            {navGroups?.map((group) => (
              <div
                key={group?.group}
                className="relative h-full flex items-center"
                ref={(el) => (dropdownRefs.current[group.group] = el)}
              >
                <button
                  onClick={() => handleGroupClick(group?.group)}
                  onKeyDown={(e) => handleKeyDown(e, group?.group)}
                  disabled={group?.allowedRolls?.length && !group?.allowedRolls?.includes(userProfile?.cat_roles?.nombre) && (!userProfile?.administrador)}
                  aria-expanded={activeDropdown === group?.group}
                  aria-haspopup="true"
                  className={`
                    flex items-center gap-2 px-4 h-full font-caption font-medium text-sm
                    transition-all duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]
                    border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1
                    ${isGroupActive(group)
                      ? 'border-primary text-primary bg-primary/5' :'border-transparent text-text-secondary hover:text-foreground hover:bg-muted'
                    }
                    disabled:opacity-40
                    disabled:cursor-not-allowed
                    disabled:hover:bg-transparent
                    disabled:hover:text-text-secondary
                  `}
                  style={{ minHeight: '48px' }}
                >
                  <Icon name={group?.icon} size={16} color="currentColor" strokeWidth={2} />
                  <span>{group?.group}</span>
                  <Icon
                    name="ChevronDown"
                    size={14}
                    color="currentColor"
                    strokeWidth={2}
                    className={`transition-transform duration-[250ms] ${activeDropdown === group?.group ? 'rotate-180' : ''}`}
                  />
                </button>

                {/* Dropdown */}
                {activeDropdown === group?.group && (
                  <div
                    className="absolute top-full left-0 mt-0 w-56 bg-card border border-border rounded-md shadow-lg z-dropdown overflow-hidden"
                    role="menu"
                    aria-label={`Menú ${group?.group}`}
                  >
                    {group?.items?.map((item) =>{ 
                      const isDisabled =
                        item?.allowedRolls?.length &&
                        !item?.allowedRolls?.includes(userProfile?.cat_roles?.nombre) &&
                        !userProfile?.administrador;
                      return (
                        <Link
                          key={item?.path}
                          to={isDisabled ? "#" : item?.path}
                          onClick={(e) => {
                            if (isDisabled) e?.preventDefault();
                          }}
                          role="menuitem"
                          className={`
                            flex items-center gap-3 px-4 py-3 font-caption text-sm
                            transition-all duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring
                            ${isItemActive(item?.path)
                              ? 'bg-primary text-primary-foreground'
                              : 'text-card-foreground hover:bg-muted hover:text-foreground'
                            }
                            ${isDisabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''}
                          `}
                          style={{ minHeight: '48px' }}
                        >
                          <Icon name={item?.icon} size={16} color="currentColor" strokeWidth={2} />
                          <span>{item?.label}</span>
                          {isItemActive(item?.path) && (
                            <Icon name="Check" size={14} color="currentColor" strokeWidth={2.5} className="ml-auto" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right side actions */}
          <div className="ml-auto flex items-center gap-2 pr-4">
            {/* Current route indicator on desktop */}
            <div className="hidden lg:flex items-center gap-2 text-text-secondary font-caption text-sm">
              <div className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
              <span>Sistema Activo</span>
            </div>

            {/* Logout button desktop */}
            <button
              onClick={async () => { await signOut(); navigate('/login', { replace: true }); }}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-[250ms] font-caption text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={user?.email || 'Cerrar sesión'}
            >
              <Icon name="LogOut" size={16} color="currentColor" strokeWidth={2} />
              <span>Salir</span>
            </button>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden flex items-center justify-center w-12 h-12 rounded-md text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-drawer"
            >
              <Icon name={mobileOpen ? 'X' : 'Menu'} size={22} color="currentColor" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="mobile-overlay lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      {/* Mobile Drawer */}
      <div
        id="mobile-drawer"
        className={`mobile-drawer lg:hidden ${mobileOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-4 h-[60px] border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="nav-logo">
              <Icon name="Cog" size={18} color="currentColor" strokeWidth={2} />
            </div>
            <span className="nav-logo-text">Neuronize Tracker</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center w-10 h-10 rounded-md text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-[250ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Cerrar menú"
          >
            <Icon name="X" size={20} color="currentColor" strokeWidth={2} />
          </button>
        </div>

        {/* Drawer Navigation */}
        <nav className="p-3" aria-label="Navegación móvil">
          {navGroups?.map((group) => (
            <div key={group?.group} className="mb-2">
              <div className="flex items-center gap-2 px-3 py-2 text-text-secondary font-caption font-medium text-xs uppercase tracking-wider">
                <Icon name={group?.icon} size={14} color="currentColor" strokeWidth={2} />
                <span>{group?.group}</span>
              </div>
              <div className="space-y-1">
                {group?.items?.map((item) => (
                  <Link
                    key={item?.path}
                    to={item?.path}
                    className={`
                      flex items-center gap-3 px-3 py-3 rounded-md font-caption text-sm
                      transition-all duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                      ${isItemActive(item?.path)
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-card-foreground hover:bg-muted hover:text-foreground'
                      }
                    `}
                    style={{ minHeight: '48px' }}
                  >
                    <Icon name={item?.icon} size={18} color="currentColor" strokeWidth={2} />
                    <span>{item?.label}</span>
                    {isItemActive(item?.path) && (
                      <Icon name="ChevronRight" size={14} color="currentColor" strokeWidth={2.5} className="ml-auto" />
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Drawer Footer */}
        <div className="mt-auto p-4 border-t border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-text-secondary font-caption text-xs">
              <div className="w-2 h-2 rounded-full bg-success flex-shrink-0" aria-hidden="true" />
              <span>Sistema Activo — v2.4.1</span>
            </div>
            <button
              onClick={async () => { await signOut(); navigate('/login', { replace: true }); setMobileOpen(false); }}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-text-secondary hover:text-foreground hover:bg-muted transition-all duration-[250ms] font-caption text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon name="LogOut" size={14} color="currentColor" strokeWidth={2} />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}