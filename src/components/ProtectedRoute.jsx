import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Accès aux fonctionnalités réservées aux utilisateurs authentifiés
// (+ restriction par rôle, comme dans le diagramme de cas d'utilisation).

const HOME = { admin: '/admin', caissier: '/caisse', client: '/client' };

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME[user.role] || '/login'} replace />;
  return children;
}

export function homePath(role) {
  return HOME[role] || '/login';
}
