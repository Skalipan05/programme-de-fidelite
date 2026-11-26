import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function RecompensesClient() {
  const { user } = useAuth();
  const { data, getCarteClient, addEchange } = useData();

  const { carte } = getCarteClient(user.email);
  const [message, setMessage] = useState(null); // { ok, text }

  if (!carte) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Aucune carte de fidélité trouvée</h3>
        </div>
      </div>
    );
  }

  const echanger = (recompenseId) => {
    setMessage(null);
    const res = addEchange({ carteId: carte.id, recompenseId });
    setMessage({ ok: res.ok, text: res.message });
  };

  const recs = data.recompenses.filter((r) => r.actif);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Récompenses disponibles</h2>
          <p className="page-sub">
            Vous avez <strong>{carte.soldePoints} points</strong> à dépenser.
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.ok ? 'alert-success' : 'alert-error'}`}>{message.text}</div>
      )}

      {recs.length === 0 ? (
        <div className="empty-state">
          <h3>Aucune récompense disponible</h3>
          <p>Revenez bientôt !</p>
        </div>
      ) : (
        <div className="grid-recompenses">
          {recs.map((r) => {
            const suffisant = carte.soldePoints >= r.coutPoints;
            const dispo = r.stock > 0;
            const possible = suffisant && dispo;
            return (
              <div key={r.id} className={`rec-card ${possible ? '' : 'rec-card-disabled'}`}>
                <div className="rec-head">
                  <h4>{r.nom}</h4>
                  <span className="badge badge-cost">{r.coutPoints} pts</span>
                </div>
                <p className="muted rec-desc">{r.description}</p>
                <div className="rec-foot">
                  <span className={`badge ${dispo ? 'badge-green' : 'badge-red'}`}>
                    {dispo ? `Stock : ${r.stock}` : 'Stock épuisé'}
                  </span>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!possible}
                    onClick={() => echanger(r.id)}
                    title={!suffisant ? 'Solde insuffisant' : ''}
                  >
                    Échanger
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
