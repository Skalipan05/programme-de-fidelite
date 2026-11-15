import { createContext, useContext, useState } from 'react';
import { UTILISATEURS } from '../data/mockData';

// Authentification "mock" — remplacée ensuite par Sanctum/JWT côté Laravel
// (même logique que le diagramme de séquence : vérifier les identifiants → token/401).

const AuthContext = createContext(null);

const USERS_KEY = 'pf_users_v3';
const SESSION_KEY = 'pf_session_v3';

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return UTILISATEURS;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadUsers);
  const [user, setUser] = useState(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const persistUsers = (next) => {
    setUsers(next);
    localStorage.setItem(USERS_KEY, JSON.stringify(next));
  };

  const login = (email, motDePasse) => {
    const emailNorm = String(email).trim().toLowerCase();
    const account = users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!account) {
      return {
        ok: false,
        message: "Aucun compte n'existe avec cet email. Veuillez d'abord créer un compte (Inscription).",
      };
    }
    if (account.motDePasse !== String(motDePasse).trim()) {
      return {
        ok: false,
        message: 'Mot de passe incorrect.',
      };
    }
    setUser(account);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(account));
    return { ok: true, user: account };
  };

  const register = ({ nom, email, motDePasse }) => {
    if (users.some((u) => u.email.toLowerCase() === String(email).trim().toLowerCase())) {
      return { ok: false, message: 'Cet email est déjà utilisé.' };
    }
    const newUser = { id: Date.now(), nom: nom.trim(), email: String(email).trim(), motDePasse, role: 'client' };
    persistUsers([...users, newUser]);
    setUser(newUser);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
    return { ok: true, user: newUser };
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  return <AuthContext.Provider value={{ user, users, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
