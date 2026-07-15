import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children,allowedRolles }) => {
  const { user, loading,userProfile,profileLoading } = useAuth();

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-gray-400 text-sm">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  //console.log(userProfile);  
  //console.log(allowedRolles || null);

  if ( (allowedRolles && !allowedRolles.includes(userProfile.cat_roles.nombre)) && (!userProfile.administrador) ) {
    //console.log(!allowedRolles.includes(userProfile?.cat_roles?.nombre));
    return <Navigate to="*" replace />;

  }

  return children;
};

export default ProtectedRoute;
