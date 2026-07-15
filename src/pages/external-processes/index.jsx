import React, { useState, useEffect, useCallback } from 'react';
import TopNavigation from 'components/ui/TopNavigation';
import Icon from 'components/AppIcon';


import GenerarOrden from './components/GenerarOrden';
import Recepcion from './components/Recepcion';
import Historial from  './components/HistorialOrdenes';

export default function ExternalProcesses() {
  const [activeTab, setActiveTab] = useState('generar');

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <main className="pt-[60px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon name="ArrowLeftRight" size={20} color="var(--color-primary)" strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Procesos Externos</h1>
                <p className="text-sm text-text-secondary">Gestión de órdenes de salida y recepción de procesos externos</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-muted p-1 rounded-lg w-fit">
            <button
              onClick={() => setActiveTab('generar')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === 'generar' ?'bg-card text-foreground shadow-sm' :'text-text-secondary hover:text-foreground'
              }`}
            >
              <Icon name="FilePlus" size={16} color="currentColor" strokeWidth={2} />
              Generar Orden
            </button>
              <button
              onClick={() => setActiveTab('historial')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === 'historial' ?'bg-card text-foreground shadow-sm' :'text-text-secondary hover:text-foreground'
              }`}
            >
              <Icon name="FilePlus" size={16} color="currentColor" strokeWidth={2} />
              Historial Ordenes
            </button>
            <button
              onClick={() => setActiveTab('recepcion')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === 'recepcion' ?'bg-card text-foreground shadow-sm' :'text-text-secondary hover:text-foreground'
              }`}
            >
              <Icon name="PackageCheck" size={16} color="currentColor" strokeWidth={2} />
              Recepción
            </button>
          </div>

          {/* Content */}
          {activeTab === 'generar' ? <GenerarOrden /> : activeTab === 'historial' ? <Historial/> : <Recepcion />}
        </div>
      </main>
    </div>
  );
}
