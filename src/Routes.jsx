import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
import NotFound from "pages/NotFound";
import ProtectedRoute from "components/ProtectedRoute";
import LoginPage from "./pages/login";
import OrderReception from './pages/order-reception';
import OperatorMobileInterface from './pages/operator-mobile-interface';
import QualityInspection from './pages/quality-inspection';
import ProductionDashboard from './pages/production-dashboard';
import SalesStatusPortal from './pages/sales-status-portal';
import LotManagement from './pages/lot-management';
import Catalogos from './pages/catalogos';
import ExternalProcesses from './pages/external-processes';
import HistorialLotesCompletos from './pages/historial-lotes-completos';
import LotMatrixView from './pages/lot-matrix-view';
import LotesEjecucion from './pages/lotes-ejecucion';

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <RouterRoutes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes */}
          <Route path="/" element={<ProtectedRoute><LotManagement /></ProtectedRoute>} />
          <Route path="/order-reception" element={<ProtectedRoute><OrderReception /></ProtectedRoute>} />
          <Route path="/operator-mobile-interface" element={<ProtectedRoute><OperatorMobileInterface /></ProtectedRoute>} />
          <Route path="/quality-inspection" element={<ProtectedRoute><QualityInspection /></ProtectedRoute>} />
          <Route path="/production-dashboard" element={<ProtectedRoute><ProductionDashboard /></ProtectedRoute>} />
          <Route path="/sales-status-portal" element={<ProtectedRoute><SalesStatusPortal /></ProtectedRoute>} />
          <Route path="/lot-management" element={<ProtectedRoute allowedRolles={["Comercial","Direccion"]} ><LotManagement /></ProtectedRoute>} />
          <Route path="/catalogos" element={<ProtectedRoute><Catalogos /></ProtectedRoute>} />
          <Route path="/external-processes" element={<ProtectedRoute><ExternalProcesses /></ProtectedRoute>} />
          <Route path="/historial-lotes-completos" element={<ProtectedRoute allowedRolles={["Comercial","Direccion"]} > <HistorialLotesCompletos /> </ProtectedRoute>} />
          <Route path="/lot-matrix-view" element={<ProtectedRoute><LotMatrixView /></ProtectedRoute>} />
          <Route path="/lotes-ejecucion" element={<ProtectedRoute><LotesEjecucion /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </RouterRoutes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;
