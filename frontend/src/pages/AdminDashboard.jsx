import { useData } from '../context/DataContext';
import StatCard from '../components/StatCard';
import NiveauBadge from '../components/NiveauBadge';
import { exportStatsPDF, exportStatsExcel } from '../utils/export';

export default function AdminDashboard() {
  const { data, getClient } = useData();

  const cartesActives = data.cartes.filter((c) => c.statut === 'active').length;
  const pointsDistribues = data.achats.reduce((s, a) => s + a.pointsGagnes, 0);
  const pointsDepenses = data.echanges.reduce((s, e) => s + e.pointsUtilises, 0);

  const derniersAchats = [...data.achats].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Tableau de bord administrateur</h2>
          <p className="page-sub">Vue globale du programme de fidélité</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={() => exportStatsPDF(data)}>
            ⬇ Exporter PDF
          </button>
          <button className="btn btn-outline" onClick={() => exportStatsExcel(data)}>
            ⬇ Exporter Excel
          </button>
        </div>
      </div>

      <div className="grid-stats">
        <StatCard icon="👥" valeur={data.clients.length} label="Clients" />
        <StatCard icon="💳" valeur={cartesActives} label="Cartes actives" />
        <StatCard icon="🛍️" valeur={data.achats.length} label="Achats enregistrés" />
        <StatCard icon="💠" valeur={pointsDistribues} label="Points distribués" />
        <StatCard icon="🎁" valeur={pointsDepenses} label="Points dépensés" />
      </div>

      <div className="card">
        <h3 className="card-title">Derniers achats</h3>
        {derniersAchats.length === 0 ? (
          <p className="muted">Aucun achat pour le moment.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Client</th>
                <th>Carte</th>
                <th>Montant</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {derniersAchats.map((a) => {
                const carte = data.cartes.find((c) => c.id === a.carteId);
                const client = getClient(carte?.clientId);
                return (
                  <tr key={a.id}>
                    <td>{new Date(a.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                    <td>{client?.nom}</td>
                    <td>{carte?.numero}</td>
                    <td>{Number(a.montant).toFixed(2)} DH</td>
                    <td className="points-in">+{a.pointsGagnes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Répartition des clients par niveau</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Niveau</th>
              <th>Seuil</th>
              <th>Bonus</th>
              <th className="text-right">Nombre de cartes</th>
            </tr>
          </thead>
          <tbody>
            {data.niveaux.map((n) => {
              const nb = data.cartes.filter((c) => {
                const niveau = data.niveaux
                  .filter((x) => x.seuilPoints <= c.soldePoints)
                  .sort((a, b) => b.seuilPoints - a.seuilPoints)[0];
                return niveau?.id === n.id;
              }).length;
              return (
                <tr key={n.id}>
                  <td>
                    <NiveauBadge nom={n.nom} />
                  </td>
                  <td>{n.seuilPoints} pts</td>
                  <td>{n.tauxBonus}%</td>
                  <td className="text-right">{nb}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
