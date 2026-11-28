import { useState } from 'react';
import { useData } from '../../context/DataContext';

// CRUD des récompenses — même logique que le diagramme de séquence "ajouter une récompense"
const VIDE = { nom: '', description: '', coutPoints: '', stock: '' };

export default function Recompenses() {
  const { data, addRecompense, updateRecompense, deleteRecompense } = useData();
  const [form, setForm] = useState(VIDE);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState(null);

  const set = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!form.nom.trim()) return setMsg({ ok: false, text: 'Le nom est obligatoire.' });
    if (Number(form.coutPoints) <= 0) return setMsg({ ok: false, text: 'Le coût en points doit être supérieur à 0.' });

    const patch = {
      nom: form.nom,
      description: form.description,
      coutPoints: Number(form.coutPoints),
      stock: Number(form.stock) || 0,
    };

    if (editId) {
      const res = await updateRecompense(editId, patch);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: 'Récompense modifiée ✓' });
    } else {
      const res = await addRecompense(patch);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      setMsg({ ok: true, text: 'Récompense créée ✓' });
    }
    setForm(VIDE);
    setEditId(null);
  };

  const modifier = (r) => {
    setEditId(r.id);
    setForm({ nom: r.nom, description: r.description, coutPoints: r.coutPoints, stock: r.stock });
    setMsg(null);
  };

  const basculer = async (r) => {
    const res = await updateRecompense(r.id, { actif: !r.actif });
    if (!res.ok) setMsg({ ok: false, text: res.message });
  };

  const supprimer = async (r) => {
    if (window.confirm(`Supprimer la récompense « ${r.nom} » ?`)) {
      const res = await deleteRecompense(r.id);
      if (!res.ok) return setMsg({ ok: false, text: res.message });
      if (editId === r.id) {
        setEditId(null);
        setForm(VIDE);
      }
      setMsg({ ok: true, text: 'Récompense supprimée ✓' });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Récompenses</h2>
          <p className="page-sub">Le catalogue que les clients peuvent échanger contre leurs points</p>
        </div>
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.text}</div>}

      <form className="card form-cards" onSubmit={submit}>
        <h3 className="card-title">{editId ? '✏️ Modifier la récompense' : '➕ Nouvelle récompense'}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="nom">Nom</label>
            <input id="nom" className="input" value={form.nom} onChange={set('nom')} placeholder="Ex : Café offert" required />
          </div>
          <div className="form-group grow">
            <label htmlFor="desc">Description</label>
            <input id="desc" className="input" value={form.description} onChange={set('description')} placeholder="Description courte" />
          </div>
          <div className="form-group">
            <label htmlFor="cout">Coût (points)</label>
            <input id="cout" className="input" type="number" min="1" value={form.coutPoints} onChange={set('coutPoints')} required />
          </div>
          <div className="form-group">
            <label htmlFor="stock">Stock</label>
            <input id="stock" className="input" type="number" min="0" value={form.stock} onChange={set('stock')} required />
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
              <th>Description</th>
              <th>Coût</th>
              <th>Stock</th>
              <th>État</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.recompenses.map((r) => (
              <tr key={r.id} className={r.actif ? '' : 'row-muted'}>
                <td>
                  <strong>{r.nom}</strong>
                </td>
                <td className="muted">{r.description}</td>
                <td>{r.coutPoints} pts</td>
                <td>{r.stock}</td>
                <td>
                  <span className={`badge ${r.actif ? 'badge-green' : 'badge-red'}`}>{r.actif ? 'Active' : 'Désactivée'}</span>
                </td>
                <td className="text-right">
                  <button className="btn btn-sm btn-outline" onClick={() => modifier(r)}>
                    Modifier
                  </button>{' '}
                  <button className="btn btn-sm btn-warn" onClick={() => basculer(r)}>
                    {r.actif ? 'Désactiver' : 'Activer'}
                  </button>{' '}
                  <button className="btn btn-sm btn-danger" onClick={() => supprimer(r)}>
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
