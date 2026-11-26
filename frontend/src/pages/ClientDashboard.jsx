import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import StatCard from '../components/StatCard';
import NiveauBadge from '../components/NiveauBadge';

export default function ClientDashboard() {
  const { user } = useAuth();
  const { data, getCarteClient, getNiveau } = useData();

  const { client, carte } = getCarteClient(user.email);

  if (!client || !carte) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Aucune carte de fidélité trouvée</h3>
          <p>Veuillez contacter l'administrateur du magasin.</p>
        </div>
      </div>
    );
  }

  const niveau = getNiveau(carte.soldePoints);
  const suivants = data.niveaux.filter((n) => n.seuilPoints > carte.soldePoints).sort((a, b) => a.seuilPoints - b.seuilPoints);
  const prochainNiveau = suivants[0];
  const progress = prochainNiveau
    ? Math.min(100, Math.round((carte.soldePoints / prochainNiveau.seuilPoints) * 100))
    : 100;

  const achats = data.achats.filter((a) => a.carteId === carte.id);
  const echanges = data.echanges.filter((e) => e.carteId === carte.id);
  const totalGagnes = achats.reduce((s, a) => s + a.pointsGagnes, 0);

  // Activité récente : achats + échanges fusionnés, triés du plus récent au plus ancien
  const activite = [
    ...achats.map((a) => ({ type: 'achat', ...a })),
    ...echanges.map((e) => ({ type: 'echange', ...e, nom: data.recompenses.find((r) => r.id === e.recompenseId)?.nom })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Bonjour, {client.nom.split(' ')[0]} 👋</h2>
          <p className="page-sub">
            Carte <strong>{carte.numero}</strong> — membre depuis le {client.dateInscription}
          </p>
        </div>
        <NiveauBadge nom={niveau.nom} />
      </div>

      <div className="grid-stats">
        <StatCard icon="💠" valeur={carte.soldePoints} label="Solde actuel (points)" />
        <StatCard icon="📈" valeur={`+${totalGagnes}`} label="Points gagnés au total" />
        <StatCard icon="🎁" valeur={echanges.length} label="Récompenses échangées" />
        <StatCard icon="🛍️" valeur={achats.length} label="Achats effectués" />
      </div>

      <div className="layout-2col">
        <div className="card">
          <h3 className="card-title">Progression</h3>
          {prochainNiveau ? (
            <>
              <p className="muted">
                Encore <strong>{prochainNiveau.seuilPoints - carte.soldePoints} points</strong> pour atteindre le
                niveau <strong>{prochainNiveau.nom}</strong> (bonus {prochainNiveau.tauxBonus}%)
              </p>
              <div className="progress">
                <div style={{ width: `${progress}%` }}></div>
              </div>
              <p className="muted small-progress">
                {carte.soldePoints} / {prochainNiveau.seuilPoints} points ({progress}%)
              </p>
            </>
          ) : (
            <p className="muted">🎉 Vous avez atteint le niveau maximum ({niveau.nom}) !</p>
          )}
          <div className="info-box">
            <strong>Votre bonus actuel : {niveau.tauxBonus}%</strong> — à chaque achat, vous gagnez 1 point tous les
            10 DH, majoré de {niveau.tauxBonus}%.
          </div>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3 className="card-title">Activité récente</h3>
            <Link to="/client/historique" className="link">
              Tout voir →
            </Link>
          </div>
          {activite.length === 0 ? (
            <p className="muted">Aucune activité pour le moment.</p>
          ) : (
            <ul className="mini-list">
              {activite.map((a) => (
                <li key={a.date + a.type}>
                  <span className={a.type === 'achat' ? 'tag tag-in' : 'tag tag-out'}>
                    {a.type === 'achat' ? `+${a.pointsGagnes} pts` : `−${a.pointsUtilises} pts`}
                  </span>
                  <span className="mini-label">
                    {a.type === 'achat' ? `Achat de ${Number(a.montant).toFixed(2)} DH` : `Échange : ${a.nom}`}
                  </span>
                  <span className="mini-date">{new Date(a.date).toLocaleDateString('fr-FR')}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/client/recompenses" className="btn btn-primary btn-block">
            🎁 Échanger mes points
          </Link>
        </div>
      </div>
    </div>
  );
}
