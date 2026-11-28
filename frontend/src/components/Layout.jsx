import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LINKS = {
  client: [
    { to: '/client', label: 'Tableau de bord' },
    { to: '/client/recompenses', label: 'Récompenses' },
    { to: '/client/coupons', label: 'Mes coupons' },
    { to: '/client/historique', label: 'Historique' },
  ],
  caissier: [{ to: '/caisse', label: 'Enregistrer un achat' }],
  admin: [
    { to: '/admin', label: 'Tableau de bord' },
    { to: '/admin/clients', label: 'Clients' },
    { to: '/admin/cartes', label: 'Cartes' },
    { to: '/admin/recompenses', label: 'Récompenses' },
    { to: '/admin/niveaux', label: 'Niveaux' },
  ],
};

const ROLE_LABEL = { client: 'Client', caissier: 'Caissier', admin: 'Administrateur' };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = user ? LINKS[user.role] || [] : [];

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="brand">
          <span className="brand-icon">⭐</span>
          <span>Programme de Fidélité</span>
        </div>
        <nav className="nav-links">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-user">
          <span className="nav-name">{user?.nom}</span>
          <span className="role-chip">{ROLE_LABEL[user?.role]}</span>
          <button
            className="btn btn-outline btn-sm"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            Déconnexion
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
