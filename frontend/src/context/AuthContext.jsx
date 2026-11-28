import { createContext, useContext, useEffect, useState } from 'react';
import api, { getToken, setToken } from '../utils/api';

// Authentification réelle via l'API Laravel (Sanctum).
const AuthContext = createContext(null);
const SESSION_KEY = 'pf_session_v3';

function storedUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(storedUser);

  // Vérification du jeton au chargement (session restaurée).
  useEffect(() => {
    if (!getToken()) return;
    api('/me')
      .then((res) => {
        if (res.ok && res.data.user) {
          setUser(res.data.user);
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(res.data.user));
        } else {
          setUser(null);
          sessionStorage.removeItem(SESSION_KEY);
        }
      })
      .catch(() => {});
  }, []);

  const persist = (u) => {
    setUser(u);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
  };

  const login = async (email, motDePasse) => {
    const res = await api('/login', {
      method: 'POST',
      body: { email, password: motDePasse },
      auth: false,
    });

    if (!res.ok) {
      if (res.status === 404 || res.data.code === 'EMAIL_INCONNU') {
        return {
          ok: false,
          message: "Aucun compte n'existe avec cet email. Veuillez d'abord créer un compte (Inscription).",
        };
      }
      if (res.status === 401 || res.data.code === 'MOT_DE_PASSE_INCORRECT') {
        return { ok: false, message: 'Mot de passe incorrect.' };
      }
      return { ok: false, message: res.data.message || 'Connexion impossible.' };
    }

    setToken(res.data.token);
    persist(res.data.user);
    return { ok: true, user: res.data.user };
  };

  const register = async ({ nom, email, motDePasse, telephone }) => {
    const res = await api('/register', {
      method: 'POST',
      body: { nom, email, password: motDePasse, telephone },
      auth: false,
    });

    if (!res.ok) {
      return { ok: false, message: res.data.message || 'Inscription impossible.' };
    }

    setToken(res.data.token);
    persist(res.data.user);
    return { ok: true, user: res.data.user };
  };

  const logout = async () => {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setToken(null);
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
