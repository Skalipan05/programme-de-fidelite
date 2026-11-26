import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function Register() {
  const { register } = useAuth();
  const { addClient } = useData();
  const navigate = useNavigate();

  const [form, setForm] = useState({ nom: '', email: '', telephone: '', motDePasse: '', confirmation: '' });
  const [erreur, setErreur] = useState('');

  const set = (champ) => (e) => setForm({ ...form, [champ]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    setErreur('');
    if (form.motDePasse.length < 6) return setErreur('Le mot de passe doit contenir au moins 6 caractères.');
    if (form.motDePasse !== form.confirmation) return setErreur('Les deux mots de passe ne correspondent pas.');

    const res = register({ nom: form.nom, email: form.email, motDePasse: form.motDePasse });
    if (!res.ok) return setErreur(res.message);

    // Création du client + de sa carte de fidélité (solde initial : 0)
    addClient({ nom: form.nom, email: form.email, telephone: form.telephone });
    navigate('/client', { replace: true });
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-icon brand-icon-lg">⭐</div>
        <h1 className="auth-title">Inscription</h1>
        <p className="auth-sub">Créez votre compte et gagnez des points à chaque achat</p>

        {erreur && <div className="alert alert-error">{erreur}</div>}

        <div className="form-group">
          <label htmlFor="nom">Nom complet</label>
          <input id="nom" className="input" value={form.nom} onChange={set('nom')} placeholder="Votre nom" required />
        </div>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            value={form.email}
            onChange={set('email')}
            placeholder="vous@email.com"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="tel">Téléphone</label>
          <input
            id="tel"
            className="input"
            value={form.telephone}
            onChange={set('telephone')}
            placeholder="06XXXXXXXX"
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="mdp">Mot de passe</label>
            <input id="mdp" className="input" type="password" value={form.motDePasse} onChange={set('motDePasse')} required />
          </div>
          <div className="form-group">
            <label htmlFor="conf">Confirmation</label>
            <input id="conf" className="input" type="password" value={form.confirmation} onChange={set('confirmation')} required />
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block">
          Créer mon compte
        </button>

        <p className="auth-switch">
          Déjà inscrit ? <Link to="/login">Connectez-vous</Link>
        </p>
      </form>
    </div>
  );
}
