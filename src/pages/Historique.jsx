import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function Historique() {
  const { user } = useAuth();
  const { data, getCarteClient, getRecompense } = useData();

  const { client, carte } = getCarteClient(user.email);

  if (!client || !carte) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Aucune carte de fidélité trouvée</h3>
        </div>
      </div>
    );
  }

  // Historique du "MouvementPoint" : achats (+) et échanges (−)
  const lignes = [
    ...data.achats
      .filter((a) => a.carteId === carte.id)
      .map((a) => ({
        id: `a${a.id}`,
        date: a.date,
        type: 'Achat',
        detail: `${Number(a.montant).toFixed(2)} DH`,
        points: a.pointsGagnes,
      })),
    ...data.echanges
      .filter((e) => e.carteId === carte.id)
      .map((e) => ({
        id: `e${e.id}`,
        date: e.date,
        type: 'Échange',
        detail: getRecompense(e.recompenseId)?.nom || 'Récompense supprimée',
        points: -e.pointsUtilises,
      })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Historique des transactions</h2>
          <p className="page-sub">Tous vos mouvements de points — carte {carte.numero}</p>
        </div>
      </div>

      {lignes.length === 0 ? (
        <div className="empty-state">
          <h3>Aucune transaction</h3>
          <p>Vos futurs achats apparaîtront ici.</p>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Détail</th>
                <th className="text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>
                    <span className={`tag ${l.type === 'Achat' ? 'tag-in' : 'tag-out'}`}>{l.type}</span>
                  </td>
                  <td>{l.detail}</td>
                  <td className={`text-right ${l.points >= 0 ? 'points-in' : 'points-out'}`}>
                    {l.points >= 0 ? `+${l.points}` : l.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
