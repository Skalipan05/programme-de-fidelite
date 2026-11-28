import { useState } from 'react';
import { useData } from '../../context/DataContext';

// CRUD des niveaux — modifier le taux bonus d'un niveau change le calcul des points futurs
const VIDE = { nom: '', seuilPoints: '', tauxBonus: '' };

export default function Niveaux() {
  const { data, addNiveau, updateNiveau, deleteNiveau } = useData();
  const [form, setForm] = useState(VIDE);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState(null);

  const set = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!form.nom.trim()) return setMsg({ ok: false, text: 'Le nom du niveau est obligatoire.' });

    const patch = {
      nom: form.nom.trim(),
      seuilPoints: Number(form.seuilPoints) || 0,
      tauxBonus: Number(form.tauxBonus) || 0,
    };
    const doublon = data.niveaux.some(
      (n) => n.nom.toLowerCase() === patch.nom.toLowerCase() && n.id !== editId
    );
    if (doublon) return setMsg({ ok: false, text: 'Un niveau portant ce nom existe déjà.' });

    if (editId) {
      const res = await updateNiveau(editId, patch);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: 'Niveau modifié ✓' });
    } else {
      const res = await addNiveau(patch);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: 'Niveau ajouté ✓' });
    }
    setForm(VIDE);
    setEditId(null);
  };

  const modifier = (n) => {
    setEditId(n.id);
    setForm({ nom: n.nom, seuilPoints: n.seuilPoints, tauxBonus: n.tauxBonus });
    setMsg(null);
  };

  const supprimer = async (n) => {
    if (window.confirm(`Supprimer le niveau « ${n.nom} » ?`)) {
      const res = await deleteNiveau(n.id);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      if (editId === n.id) {
        setEditId(null);
        setForm(VIDE);
      }
      setMsg({ ok: true, text: 'Niveau supprimé ✓' });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Niveaux de fidélité</h2>
          <p className="page-sub">Seuils de points et bonus appliqués au calcul des points</p>
        </div>
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.text}</div>}

      <form className="card form-cards" onSubmit={submit}>
        <h3 className="card-title">{editId ? '✏️ Modifier le niveau' : '➕ Nouveau niveau'}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="nom-niv">Nom</label>
            <input id="nom-niv" className="input" value={form.nom} onChange={set('nom')} placeholder="Ex : Diamant" required />
          </div>
          <div className="form-group">
            <label htmlFor="seuil">Seuil (points)</label>
            <input id="seuil" className="input" type="number" min="0" value={form.seuilPoints} onChange={set('seuilPoints')} required />
          </div>
          <div className="form-group">
            <label htmlFor="bonus">Bonus (%)</label>
            <input id="bonus" className="input" type="number" min="0" max="100" value={form.tauxBonus} onChange={set('tauxBonus')} required />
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
              <th>Seuil</th>
              <th>Bonus</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[...data.niveaux]
              .sort((a, b) => a.seuilPoints - b.seuilPoints)
              .map((n) => (
                <tr key={n.id}>
                  <td>
                    <strong>{n.nom}</strong>
                  </td>
                  <td>{n.seuilPoints} pts</td>
                  <td>{n.tauxBonus}%</td>
                  <td className="text-right">
                    <button className="btn btn-sm btn-outline" onClick={() => modifier(n)}>
                      Modifier
                    </button>{' '}
                    <button className="btn btn-sm btn-danger" onClick={() => supprimer(n)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
