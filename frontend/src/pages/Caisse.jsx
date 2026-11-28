import { useState } from 'react';
import { useData } from '../context/DataContext';
import NiveauBadge from '../components/NiveauBadge';
import { libelleCoupon, calculerRemise, couponDisponible } from '../data/mockData';

export default function Caisse() {
  const { data, addAchat, getCouponsCarte } = useData();

  const [recherche, setRecherche] = useState('');
  const [resultat, setResultat] = useState(null); // { client, carte } ou false si introuvable
  const [montant, setMontant] = useState('');
  const [couponId, setCouponId] = useState('');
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
      coupons: getCouponsCarte(carte.id),
    });
    setMontant('');
    setCouponId('');
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    if (!resultat || !resultat.carte) return;
    if (resultat.carte.statut !== 'active') return setMsg({ ok: false, text: 'Carte inactive — opération refusée.' });

    const res = await addAchat({
      carteId: resultat.carte.id,
      montant,
      couponId: couponId || null,
    });
    if (!res.ok) return setMsg({ ok: false, text: res.message });

    const libelle = res.coupon?.libelle || libelleCoupon(res.coupon || {});
    const detailCoupon = res.coupon
      ? ` — coupon ${res.coupon.code} : -${res.remise} DH (${libelle})`
      : '';
    setMsg({
      ok: true,
      text: `Achat enregistré ✓  +${res.points} points — montant payé : ${res.montantFinal.toFixed(2)} DH${detailCoupon} — nouveau solde : ${res.nouveauSolde} points (${res.niveau.nom} — bonus ${res.niveau.tauxBonus}%)`,
    });
    // Actualise l'affichage du solde/niveau après l'achat
    setResultat((ancien) => ({
      ...ancien,
      carte: { ...ancien.carte, soldePoints: res.nouveauSolde },
      niveau: data.niveaux.filter((n) => n.seuilPoints <= res.nouveauSolde).sort((a, b) => b.seuilPoints - a.seuilPoints)[0],
      coupons: (ancien.coupons || []).filter((c) => c.id !== res.coupon?.id),
      achats: [{
        id: res.achat?.id || Date.now(),
        carteId: resultat.carte.id,
        montant: res.montantFinal,
        remise: res.remise,
        couponId: res.coupon?.id || null,
        pointsGagnes: res.points,
        date: new Date().toISOString(),
      }, ...(ancien.achats || [])],
    }));
    setMontant('');
    setCouponId('');
  };

  // تُحسب من البيانات الحية (وليست نسخة وقت البحث) : أي coupon يشتريه
  // العميل في تبويب آخر يظهر فوراً عند الكاسير حتى دون إعادة البحث.
  const couponsClient = resultat?.carte
    ? (data.coupons || []).filter(
        (c) => c.carteId === resultat.carte.id && couponDisponible(c)
      )
    : [];
  // Regroupement par type / valeur / date d'expiration : une seule ligne avec quantité.
  const groupesCoupons = Object.values(
    couponsClient.reduce((acc, c) => {
      const key = `${c.typeRemise}-${c.valeur}-${c.dateExpiration}`;
      if (!acc[key]) acc[key] = { coupon: c, quantite: 0 };
      acc[key].quantite += 1;
      return acc;
    }, {})
  );
  const couponChoisi = couponsClient.find((c) => c.id === Number(couponId));
  const formatOptionCoupon = (c, quantite) => {
    const reduction = c.typeRemise === 'pourcentage'
      ? `- ${c.valeur}%`
      : `- ${c.valeur} DH`;
    const d = String(c.dateExpiration || '').split('-');
    const date = d.length === 3 ? `${d[2]}/${d[1]}/${d[0].slice(2)}` : '';
    return `coupon ${reduction} (quantité : ${quantite}) (expire le : ${date})`;
  };
  const remiseApercu = couponChoisi ? calculerRemise(couponChoisi, montant) : 0;
  const apercu = remiseApercu > 0 && Number(montant) > 0
    ? `Réduction ${libelleCoupon(couponChoisi)} : -${remiseApercu.toFixed(2)} DH — à payer : ${(Number(montant) - remiseApercu).toFixed(2)} DH`
    : null;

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
              <div className="form-group">
                <label htmlFor="coupon">Coupon du client (optionnel)</label>
                <select
                  id="coupon"
                  className="input"
                  value={couponId}
                  onChange={(e) => setCouponId(e.target.value)}
                >
                  <option value="">Aucun coupon</option>
                  {groupesCoupons.map((g) => (
                    <option
                      key={`${g.coupon.typeRemise}-${g.coupon.valeur}-${g.coupon.dateExpiration}`}
                      value={g.coupon.id}
                    >
                      {formatOptionCoupon(g.coupon, g.quantite)}
                    </option>
                  ))}
                </select>
              </div>
              {apercu && <div className="alert alert-success">{apercu}</div>}
              <button className="btn btn-primary btn-block" type="submit" disabled={resultat.carte.statut !== 'active'}>
                Enregistrer l'achat
              </button>
            </form>
            <p className="muted small-gap">
              Règle : 10 DH = 1 point, majoré du bonus du niveau. Les points sont calculés sur le montant après réduction.
            </p>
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
                <th>Coupon</th>
                <th>Points gagnés</th>
              </tr>
            </thead>
            <tbody>
              {resultat.achats.slice(0, 5).map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>{Number(a.montant).toFixed(2)} DH{a.remise > 0 ? ` (-${Number(a.remise).toFixed(2)} DH)` : ''}</td>
                  <td>{a.couponId ? `Coupon #${a.couponId}` : '—'}</td>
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
