import { useState } from 'react';
import { useData } from '../../context/DataContext';
import NiveauBadge from '../../components/NiveauBadge';

// CRUD des cartes : création, modification (solde/statut), suppression
const VIDE = { clientId: '', soldePoints: 0 };

export default function Cartes() {
  const { data, getNiveau, addCarte, updateCarte, deleteCarte, getClient } = useData();
  const [form, setForm] = useState(VIDE);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState(null);

  const aDejaCarte = (clientId) => data.cartes.some((x) => x.clientId === clientId);
  const clientsSansCarte = data.clients.filter((c) => !aDejaCarte(c.id));
  // Le formulaire de création n'est utile que si un client est resté sans carte
  // (après une suppression par exemple) — sinon il est masqué.
  const afficherForm = editId || clientsSansCarte.length > 0;

  const submit = (e) => {
    e.preventDefault();
    setMsg(null);

    if (editId) {
      updateCarte(editId, { soldePoints: Number(form.soldePoints) || 0 });
      setMsg({ ok: true, text: 'Carte modifiée ✓' });
    } else {
      if (!form.clientId) {
        return setMsg({
          ok: false,
          text: 'Veuillez sélectionner un client sans carte (ou créez un nouveau client).',
        });
      }
      const carte = addCarte({ clientId: Number(form.clientId), soldePoints: form.soldePoints });
      setMsg({ ok: true, text: `Carte ${carte.numero} créée ✓` });
    }
    setForm(VIDE);
    setEditId(null);
  };

  const modifier = (carte) => {
    setEditId(carte.id);
    setForm({ clientId: String(carte.clientId), soldePoints: carte.soldePoints });
    setMsg(null);
  };

  const supprimer = (carte) => {
    if (window.confirm(`Supprimer la carte ${carte.numero} et son historique ?`)) {
      deleteCarte(carte.id);
      if (editId === carte.id) {
        setEditId(null);
        setForm(VIDE);
      }
      setMsg({ ok: true, text: 'Carte supprimée ✓' });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Cartes de fidélité</h2>
          <p className="page-sub">Gestion des cartes et de leurs soldes de points</p>
        </div>
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.text}</div>}

      {afficherForm ? (
        <form className="card form-cards" onSubmit={submit}>
          <h3 className="card-title">{editId ? '✏️ Modifier la carte' : '➕ Nouvelle carte'}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="client">Client</label>
            <select
              id="client"
              className="input"
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              disabled={!!editId}
              required
            >
              <option value="">— Choisir un client —</option>
              {editId ? (
                <option value={form.clientId}>{getClient(Number(form.clientId))?.nom}</option>
              ) : (
                data.clients.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    disabled={aDejaCarte(c.id)}
                  >
                    {c.nom} ({c.email}){aDejaCarte(c.id) ? ' — a déjà une carte' : ''}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="solde">Solde de points</label>
            <input
              id="solde"
              className="input"
              type="number"
              min="0"
              value={form.soldePoints}
              onChange={(e) => setForm({ ...form, soldePoints: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              {editId ? 'Enregistrer' : 'Créer la carte'}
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
      ) : (
        <div className="card info-box" style={{ background: 'var(--primary-soft)' }}>
          ℹ️ Chaque client reçoit automatiquement sa carte à sa création. Ce formulaire apparaît
          uniquement si un client est resté sans carte (par exemple après une suppression).
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>N° carte</th>
              <th>Client</th>
              <th>Solde</th>
              <th>Niveau</th>
              <th>Statut</th>
              <th>Créée le</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.cartes.map((c) => {
              const client = getClient(c.clientId);
              const niveau = getNiveau(c.soldePoints);
              return (
                <tr key={c.id} className={c.statut !== 'active' ? 'row-muted' : ''}>
                  <td>
                    <strong>{c.numero}</strong>
                  </td>
                  <td>{client?.nom}</td>
                  <td>{c.soldePoints} pts</td>
                  <td>
                    <NiveauBadge nom={niveau?.nom || 'Bronze'} />
                  </td>
                  <td>
                    <span className={`badge ${c.statut === 'active' ? 'badge-green' : 'badge-red'}`}>
                      {c.statut === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{c.dateCreation}</td>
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
            {data.cartes.length === 0 && (
              <tr>
                <td colSpan="7" className="muted text-center">
                  Aucune carte enregistrée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
