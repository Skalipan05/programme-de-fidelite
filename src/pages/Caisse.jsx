import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import NiveauBadge from '../components/NiveauBadge';

export default function Caisse() {
  const { user } = useAuth();
  const { data, addAchat } = useData();

  const [recherche, setRecherche] = useState('');
  const [resultat, setResultat] = useState(null); // { client, carte } ou false si introuvable
  const [montant, setMontant] = useState('');
  const [msg, setMsg] = useState(null); // { ok, text }

  const rechercher = (e) => {
    e.preventDefault();
    setMsg(null);
    const q = recherche.trim().toLowerCase();
    if (!q) return;

    // Recherche par email, nom, téléphone du client OU numéro de carte
    const client = data.clients.find(
      (c) =>
        c.email.toLowerCase() === q ||
        c.nom.toLowerCase().includes(q) ||
        (c.telephone && c.telephone.includes(q))
    );
    const parCarte = data.cartes.find((c) => c.numero.toLowerCase() === q);
    const clientId = client ? client.id : parCarte ? parCarte.clientId : null;

    if (!clientId) return setResultat(false);

    const carte = data.cartes.find((c) => c.clientId === clientId);
    if (!carte) return setResultat(false);

    setResultat({
      client: data.clients.find((c) => c.id === clientId),
      carte,
      niveau: data.niveaux.filter((n) => n.seuilPoints <= carte.soldePoints).sort((a, b) => b.seuilPoints - a.seuilPoints)[0],
      achats: data.achats.filter((a) => a.carteId === carte.id).sort((a, b) => new Date(b.date) - new Date(a.date)),
    });
    setMontant('');
  };

  const enregistrer = (e) => {
    e.preventDefault();
    if (!resultat || !resultat.carte) return;
    if (resultat.carte.statut !== 'active') return setMsg({ ok: false, text: 'Carte inactive — opération refusée.' });

    const res = addAchat({ carteId: resultat.carte.id, montant, caissier: user.nom });
    if (!res.ok) return setMsg({ ok: false, text: res.message });

    setMsg({
      ok: true,
      text: `Achat enregistré ✓  +${res.points} points — nouveau solde : ${res.nouveauSolde} points (${res.niveau.nom} — bonus ${res.niveau.tauxBonus}%)`,
    });
    // Actualise l'affichage du solde/niveau après l'achat
    setResultat((ancien) => ({
      ...ancien,
      carte: { ...ancien.carte, soldePoints: res.nouveauSolde },
      niveau: data.niveaux.filter((n) => n.seuilPoints <= res.nouveauSolde).sort((a, b) => b.seuilPoints - a.seuilPoints)[0],
    }));
    setMontant('');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Enregistrer un achat</h2>
          <p className="page-sub">Recherchez le client puis saisissez le montant de l'achat</p>
        </div>
      </div>

      <form className="card search-bar" onSubmit={rechercher}>
        <input
          className="input"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Nom, email, téléphone ou n° de carte (ex : FID-000001)…"
        />
        <button className="btn btn-primary" type="submit">
          Rechercher
        </button>
      </form>

      {resultat === false && (
        <div className="alert alert-error">Aucun client trouvé pour cette recherche.</div>
      )}

      {resultat && resultat.client && (
        <div className="layout-2col">
          <div className="card">
            <h3 className="card-title">Client</h3>
            <table className="table table-plain">
              <tbody>
                <tr>
                  <th>Nom</th>
                  <td>{resultat.client.nom}</td>
                </tr>
                <tr>
                  <th>Email</th>
                  <td>{resultat.client.email}</td>
                </tr>
                <tr>
                  <th>N° de carte</th>
                  <td>{resultat.carte.numero}</td>
                </tr>
                <tr>
                  <th>Solde</th>
                  <td>
                    <strong>{resultat.carte.soldePoints} points</strong>
                  </td>
                </tr>
                <tr>
                  <th>Niveau</th>
                  <td>
                    <NiveauBadge nom={resultat.niveau?.nom || 'Bronze'} />{' '}
                    <span className="muted">(bonus {resultat.niveau?.tauxBonus ?? 0}%)</span>
                  </td>
                </tr>
                <tr>
                  <th>Statut</th>
                  <td>
                    <span className={`badge ${resultat.carte.statut === 'active' ? 'badge-green' : 'badge-red'}`}>
                      {resultat.carte.statut === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="card">
            <h3 className="card-title">Nouvel achat</h3>
            {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-error'}`}>{msg.text}</div>}
            <form onSubmit={enregistrer}>
              <div className="form-group">
                <label htmlFor="montant">Montant de l'achat (DH)</label>
                <input
                  id="montant"
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={montant}
                  onChange={(e) => setMontant(e.target.value)}
                  placeholder="Ex : 150.00"
                  required
                />
              </div>
              <button className="btn btn-primary btn-block" type="submit" disabled={resultat.carte.statut !== 'active'}>
                Enregistrer l'achat
              </button>
            </form>
            <p className="muted small-gap">Règle : 10 DH = 1 point, majoré du bonus du niveau.</p>
          </div>
        </div>
      )}

      {resultat && resultat.achats && resultat.achats.length > 0 && (
        <div className="card">
          <h3 className="card-title">Derniers achats de ce client</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Montant</th>
                <th>Points gagnés</th>
              </tr>
            </thead>
            <tbody>
              {resultat.achats.slice(0, 5).map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>{Number(a.montant).toFixed(2)} DH</td>
                  <td className="points-in">+{a.pointsGagnes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
