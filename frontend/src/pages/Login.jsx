import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePath } from '../components/ProtectedRoute';

const DEMO = [
  ['Admin', 'admin@fidelite.ma', 'admin123'],
  ['Caissier', 'caissier@fidelite.ma', 'caisse123'],
  ['Client', 'hamza@email.com', 'client123'],
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErreur('');
    const res = await login(email, motDePasse);
    if (!res.ok) setErreur(res.message);
    else navigate(homePath(res.user.role), { replace: true });
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-icon brand-icon-lg">⭐</div>
        <h1 className="auth-title">Connexion</h1>
        <p className="auth-sub">Connectez-vous à votre compte fidélité</p>

        {erreur && <div className="alert alert-error">{erreur}</div>}

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@email.com"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="mdp">Mot de passe</label>
          <input
            id="mdp"
            className="input"
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block">
          Se connecter
        </button>

        <p className="auth-switch">
          Pas encore de compte ? <Link to="/register">Inscrivez-vous</Link>
        </p>

        <div className="demo-box">
          <div className="demo-title">Comptes de démonstration (cliquez pour remplir)</div>
          {DEMO.map(([role, mail, mdp]) => (
            <button
              key={mail}
              type="button"
              className="demo-line"
              onClick={() => {
                setEmail(mail);
                setMotDePasse(mdp);
              }}
            >
              <strong>{role}</strong> — {mail} / {mdp}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
