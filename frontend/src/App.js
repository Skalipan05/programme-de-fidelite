import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import Layout from './components/Layout';
import ProtectedRoute, { homePath } from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import ClientDashboard from './pages/ClientDashboard';
import RecompensesClient from './pages/RecompensesClient';
import CouponsClient from './pages/CouponsClient';
import Historique from './pages/Historique';
import Caisse from './pages/Caisse';
import AdminDashboard from './pages/AdminDashboard';
import Clients from './pages/clients/Clients';
import Cartes from './pages/clients/Cartes';
import Recompenses from './pages/clients/Recompenses';
import Niveaux from './pages/clients/Niveaux';

// Redirige "/" vers la page d'accueil correspondant au rôle connecté
function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homePath(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/" element={<Layout />}>
              <Route index element={<RootRedirect />} />
              {/* Espace Client */}
              <Route
                path="client"
                element={
                  <ProtectedRoute roles={['client']}>
                    <ClientDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="client/recompenses"
                element={
                  <ProtectedRoute roles={['client']}>
                    <RecompensesClient />
                  </ProtectedRoute>
                }
              />
              <Route
                path="client/coupons"
                element={
                  <ProtectedRoute roles={['client']}>
                    <CouponsClient />
                  </ProtectedRoute>
                }
              />
              <Route
                path="client/historique"
                element={
                  <ProtectedRoute roles={['client']}>
                    <Historique />
                  </ProtectedRoute>
                }
              />
              {/* Espace Caissier */}
              <Route
                path="caisse"
                element={
                  <ProtectedRoute roles={['caissier']}>
                    <Caisse />
                  </ProtectedRoute>
                }
              />
              {/* Espace Admin (CRUD) */}
              <Route
                path="admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/clients"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <Clients />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/cartes"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <Cartes />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/recompenses"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <Recompenses />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/niveaux"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <Niveaux />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
}
