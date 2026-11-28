import { useState } from 'react';
import { useData } from '../../context/DataContext';
import NiveauBadge from '../../components/NiveauBadge';

// CRUD complet des clients — la création d'un client génère automatiquement sa carte
const VIDE = { nom: '', email: '', telephone: '' };

export default function Clients() {
  const { data, getNiveau, addClient, updateClient, deleteClient } = useData();
  const [form, setForm] = useState(VIDE);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState(null);

  const set = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nom.trim() || !form.email.trim()) return setMsg({ ok: false, text: 'Nom et email obligatoires.' });

    const emailExist = data.clients.some(
      (c) => c.email.toLowerCase() === form.email.trim().toLowerCase() && c.id !== editId
    );
    if (emailExist) return setMsg({ ok: false, text: 'Cet email est déjà utilisé par un autre client.' });

    if (editId) {
      const res = await updateClient(editId, { nom: form.nom, email: form.email, telephone: form.telephone });
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: 'Client modifié ✓' });
    } else {
      const res = await addClient(form);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: `Client ajouté ✓ (carte ${res.carte?.numero} créée)` });
    }
    setForm(VIDE);
    setEditId(null);
  };

  const modifier = (c) => {
    setEditId(c.id);
    setForm({ nom: c.nom, email: c.email, telephone: c.telephone });
    setMsg(null);
  };

  const supprimer = async (c) => {
    if (window.confirm(`Supprimer ${c.nom} et sa carte de fidélité ?`)) {
      const res = await deleteClient(c.id);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      if (editId === c.id) {
        setEditId(null);
        setForm(VIDE);
      }
      setMsg({ ok: true, text: 'Client supprimé ✓' });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Clients</h2>
          <p className="page-sub">Ajouter, consulter, modifier et supprimer les clients</p>
        </div>
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.text}</div>}

      <form className="card form-cards" onSubmit={submit}>
        <h3 className="card-title">{editId ? '✏️ Modifier le client' : '➕ Nouveau client'}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="nom">Nom complet</label>
            <input id="nom" className="input" value={form.nom} onChange={set('nom')} placeholder="Ex : Hamza Didouch" required />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={form.email} onChange={set('email')} placeholder="client@email.com" required />
          </div>
          <div className="form-group">
            <label htmlFor="tel">Téléphone</label>
            <input id="tel" className="input" value={form.telephone} onChange={set('telephone')} placeholder="06XXXXXXXX" />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              {editId ? 'Enregistrer' : 'Ajouter'}
            </button>
            {editId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setEditId(null);
                  setForm(VIDE);
                }}
              >
                Annuler
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Téléphone</th>
              <th>Carte</th>
              <th>Niveau</th>
              <th>Solde</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.clients.map((c) => {
              const carte = data.cartes.find((x) => x.clientId === c.id);
              const niveau = carte ? getNiveau(carte.soldePoints) : null;
              return (
                <tr key={c.id}>
                  <td>
                    <strong>{c.nom}</strong>
                  </td>
                  <td>{c.email}</td>
                  <td>{c.telephone || '—'}</td>
                  <td>{carte?.numero || '—'}</td>
                  <td>{niveau ? <NiveauBadge nom={niveau.nom} /> : '—'}</td>
                  <td>{carte?.soldePoints ?? 0} pts</td>
                  <td className="text-right">
                    <button className="btn btn-sm btn-outline" onClick={() => modifier(c)}>
                      Modifier
                    </button>{' '}
                    <button className="btn btn-sm btn-danger" onClick={() => supprimer(c)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              );
            })}
            {data.clients.length === 0 && (
              <tr>
                <td colSpan="7" className="muted text-center">
                  Aucun client enregistré.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
