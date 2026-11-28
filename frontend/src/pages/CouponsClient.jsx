import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { libelleCoupon, couponDisponible } from '../data/mockData';

export default function CouponsClient() {
  const { user } = useAuth();
  const { data, getCarteClient } = useData();
  const { carte } = getCarteClient(user.email);

  if (!carte) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Aucune carte de fidélité trouvée</h3>
        </div>
      </div>
    );
  }

  const mesCoupons = data.coupons.filter((c) => c.carteId === carte.id);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Mes coupons</h2>
          <p className="page-sub">
            Voici les bons de réduction que vous avez achetés. Présentez le code au caissier
            lors de votre prochain achat. Pour en acheter d’autres, rendez-vous dans « Récompenses ».
          </p>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Coupons disponibles ({mesCoupons.filter(couponDisponible).length})</h3>
        {mesCoupons.length === 0 ? (
          <p className="muted">
            Vous n’avez pas encore de coupon. Achetez-en dans la page « Récompenses ».
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Réduction</th>
                <th>Expire le</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {mesCoupons.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{libelleCoupon(c)}</td>
                  <td>{c.dateExpiration}</td>
                  <td>
                    <span className={`badge ${couponDisponible(c) ? 'badge-green' : 'badge-red'}`}>
                      {c.utilise ? 'Utilisé' : couponDisponible(c) ? 'Disponible' : 'Expiré'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
