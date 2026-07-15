import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TopNavigation from 'components/ui/TopNavigation';
import NotificationAlertBar from 'components/ui/NotificationAlertBar';
import QuickActionToolbar from 'components/ui/QuickActionToolbar';
import Icon from 'components/AppIcon';
import CatalogoUsuarios from './components/CatalogoUsuarios';
import CatalogoClientes from './components/CatalogoClientes';
import CatalogoProcesos from './components/CatalogoProcesos';
import CatalogoHerramientas from './components/CatalogoHerramientas';
import CatalogoCausaScrap from './components/CatalogoCausaScrap';
import CatalogoRoles from './components/CatalogoRoles';
import CatalogoPermisosEspeciales from './components/CatalogoPermisosEspeciales';

const TABS = [
  {
    id: 'roles',
    label: 'Roles',
    icon: 'Users',
    description: 'Gestión de roles del sistema',
  },
  {
    id: 'usuarios',
    label: 'Usuarios',
    icon: 'Users',
    description: 'Gestión de usuarios del sistema',
  },
  {
    id: 'clientes',
    label: 'Clientes',
    icon: 'Building2',
    description: 'Directorio de clientes',
  },
  {
    id: 'procesos',
    label: 'Procesos',
    icon: 'GitBranch',
    description: 'Procesos de manufactura disponibles',
  },
  {
    id: 'herramientas',
    label: 'Herramientas',
    icon: 'Wrench',
    description: 'Herramientas y rutas de proceso',
  },
  {
    id: 'causa-scrap',
    label: 'Causas Scrap',
    icon: 'AlertTriangle',
    description: 'Catálogo de causas de scrap',
  },
  {
    id: 'permisos-especiales',
    label: 'Permisos Especiales',
    icon: 'ShieldCheck',
    description: 'Registro de usuarios y procesos con permisos especiales',
  },
];

export default function Catalogos() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromSearch = () => {
    const params = new URLSearchParams(location.search);
    const tab = params?.get('tab');
    return TABS?.find(t => t?.id === tab) ? tab : 'usuarios';
  };

  const [activeTab, setActiveTab] = useState(getTabFromSearch);

  useEffect(() => {
    setActiveTab(getTabFromSearch());
  }, [location?.search]);

  const handleTabClick = (tabId) => {
    navigate(`/catalogos?tab=${tabId}`, { replace: true });
  };

  const currentTab = TABS?.find(t => t?.id === activeTab);

  const renderContent = () => {
    switch (activeTab) {
      case 'roles': return <CatalogoRoles />;
      case 'usuarios': return <CatalogoUsuarios />;
      case 'clientes': return <CatalogoClientes />;
      case 'procesos': return <CatalogoProcesos />;
      case 'herramientas': return <CatalogoHerramientas />;
      case 'causa-scrap': return <CatalogoCausaScrap />;
      case 'permisos-especiales': return <CatalogoPermisosEspeciales />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      {/*<NotificationAlertBar />*/}
      <QuickActionToolbar />
      <main className="pt-[60px]">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">
          {/* Page Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon name="BookOpen" size={18} className="text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Catálogos</h1>
                <p className="text-sm text-text-secondary">Administración de datos maestros del sistema</p>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="border-b border-border mb-6">
            <nav className="flex gap-0 overflow-x-auto" aria-label="Catálogos">
              {TABS?.map(tab => (
                <button
                  key={tab?.id}
                  onClick={() => handleTabClick(tab?.id)}
                  className={`
                    flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-200
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
                    ${activeTab === tab?.id
                      ? 'border-primary text-primary bg-primary/5' :'border-transparent text-text-secondary hover:text-foreground hover:border-border'
                    }
                  `}
                >
                  <Icon name={tab?.icon} size={15} />
                  <span>{tab?.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="bg-card rounded-xl border border-border shadow-sm">
            {/* Content Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Icon name={currentTab?.icon} size={16} className="text-primary" />
                <h2 className="font-semibold text-foreground">Catálogo de {currentTab?.label}</h2>
              </div>
              <p className="text-xs text-text-secondary hidden sm:block">{currentTab?.description}</p>
            </div>
            <div className="p-5">
              {renderContent()}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
