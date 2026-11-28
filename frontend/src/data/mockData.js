// Données de démonstration (mock) — seront remplacées par l'API Laravel au moment du backend.
// La logique métier calculée ici (points, niveaux) est identique à celle décrite dans les
// diagrammes de séquence (calcul des points côté API, vérification du niveau, etc.).

export const NIVEAUX = [
  { id: 1, nom: 'Bronze', seuilPoints: 0, tauxBonus: 0 },
  { id: 2, nom: 'Argent', seuilPoints: 200, tauxBonus: 5 },
  { id: 3, nom: 'Or', seuilPoints: 500, tauxBonus: 10 },
  { id: 4, nom: 'Platine', seuilPoints: 1000, tauxBonus: 15 },
  { id: 5, nom: 'Diamant', seuilPoints: 2000, tauxBonus: 20 },
  { id: 6, nom: 'Master', seuilPoints: 5000, tauxBonus: 25 },
];

export const RECOMPENSES = [
  { id: 1, nom: 'Café offert', description: 'Un café gratuit au comptoir', coutPoints: 50, stock: 20, actif: true },
  { id: 2, nom: 'Repas offert', description: 'Formule midi complète', coutPoints: 250, stock: 8, actif: true },
  { id: 3, nom: 'Sac surprise Platine', description: 'Offre exclusive membres Platine', coutPoints: 800, stock: 0, actif: true },
];

export const CLIENTS = [
  { id: 1, nom: 'Hamza Didouch', email: 'hamza@email.com', telephone: '0612345601', dateInscription: '2026-09-12' },
  { id: 2, nom: 'Omar El Fassi', email: 'omar@email.com', telephone: '0612345602', dateInscription: '2026-09-20' },
  { id: 3, nom: 'Salma Idrissi', email: 'salma@email.com', telephone: '0612345603', dateInscription: '2026-10-05' },
  { id: 4, nom: 'Karim Tazi', email: 'karim@email.com', telephone: '0612345604', dateInscription: '2026-10-18' },
];

export const CARTES = [
  { id: 1, clientId: 1, numero: 'FID-000001', soldePoints: 320, statut: 'active', dateCreation: '2026-09-12' },
  { id: 2, clientId: 2, numero: 'FID-000002', soldePoints: 640, statut: 'active', dateCreation: '2026-09-20' },
  { id: 3, clientId: 3, numero: 'FID-000003', soldePoints: 120, statut: 'active', dateCreation: '2026-10-05' },
  { id: 4, clientId: 4, numero: 'FID-000004', soldePoints: 1050, statut: 'active', dateCreation: '2026-10-18' },
];

export const ACHATS = [
  { id: 1, carteId: 1, montant: 150.0, pointsGagnes: 16, caissier: 'Caissier Ahmed', date: '2026-10-28T10:12:00' },
  { id: 2, carteId: 2, montant: 89.5, pointsGagnes: 10, caissier: 'Caissier Ahmed', date: '2026-10-29T18:40:00' },
  { id: 3, carteId: 1, montant: 45.0, pointsGagnes: 5, caissier: 'Caissier Ahmed', date: '2026-11-01T09:15:00' },
  { id: 4, carteId: 4, montant: 210.0, pointsGagnes: 24, caissier: 'Caissier Ahmed', date: '2026-11-02T14:05:00' },
];

export const ECHANGES = [
  { id: 1, carteId: 2, recompenseId: 1, pointsUtilises: 50, statut: 'Reçu', date: '2026-11-01T18:50:00' },
];

export const COUPONS = [
  { id: 1, code: 'COUP-DEMO10', typeRemise: 'pourcentage', valeur: 10, coutPoints: 100, carteId: 1, dateExpiration: '2026-12-20', actif: true, utilise: false, dateAchat: '2026-11-20T10:00:00' },
  { id: 2, code: 'COUP-DEMO50', typeRemise: 'montant_fixe', valeur: 50, coutPoints: 400, carteId: 1, dateExpiration: '2026-12-20', actif: true, utilise: false, dateAchat: '2026-11-22T15:30:00' },
];

export const OFFRES_COUPONS = [
  { id: 1, code: 'OFFRE-5PCT', typeRemise: 'pourcentage', valeur: 5, coutPoints: 50, dureeValiditeJours: 30, actif: true },
  { id: 2, code: 'OFFRE-10PCT', typeRemise: 'pourcentage', valeur: 10, coutPoints: 100, dureeValiditeJours: 30, actif: true },
  { id: 3, code: 'OFFRE-50DH', typeRemise: 'montant_fixe', valeur: 50, coutPoints: 400, dureeValiditeJours: 30, actif: true },
];

/** Libellé court d'un coupon, identique à celui renvoyé par l'API Laravel. */
export function libelleCoupon(coupon) {
  return coupon.typeRemise === 'pourcentage' ? `-${coupon.valeur} %` : `-${coupon.valeur} DH`;
}

/** Montant de la remise appliquée à un achat. */
export function calculerRemise(coupon, montant) {
  if (!coupon) return 0;
  const m = Number(montant) || 0;
  if (coupon.typeRemise === 'pourcentage') return Math.round(m * coupon.valeur) / 100;
  return Math.min(coupon.valeur, m);
}

/** Un coupon est utilisable s'il est actif, non utilisé et non expiré. */
export function couponDisponible(coupon) {
  if (!coupon || !coupon.actif || coupon.utilise) return false;
  const auj = new Date().toISOString().slice(0, 10);
  return !coupon.dateExpiration || coupon.dateExpiration >= auj;
}

export const UTILISATEURS = [
  { id: 1, nom: 'Admin Général', email: 'admin@fidelite.ma', motDePasse: 'admin123', role: 'admin' },
  { id: 2, nom: 'Caissier Ahmed', email: 'caissier@fidelite.ma', motDePasse: 'caisse123', role: 'caissier' },
  { id: 3, nom: 'Hamza Didouch', email: 'hamza@email.com', motDePasse: 'client123', role: 'client' },
  { id: 4, nom: 'Omar El Fassi', email: 'omar@email.com', motDePasse: 'client123', role: 'client' },
  { id: 5, nom: 'Salma Idrissi', email: 'salma@email.com', motDePasse: 'client123', role: 'client' },
  { id: 6, nom: 'Karim Tazi', email: 'karim@email.com', motDePasse: 'client123', role: 'client' },
];

/**
 * Règle métier (même logique que dans le diagramme de séquence "enregistrer un achat") :
 * 10 DH dépensés = 1 point de base, majoré du bonus du niveau du client.
 */
export function calculerPoints(montant, tauxBonus) {
  const base = Math.floor(montant / 10);
  if (base <= 0) return 0;
  return Math.round(base * (1 + (tauxBonus || 0) / 100));
}

/** Niveau atteint pour un solde de points donné (désigné par le seuil). */
export function niveauPour(soldePoints, niveaux) {
  const tries = [...niveaux].sort((a, b) => a.seuilPoints - b.seuilPoints);
  let res = tries[0];
  for (const n of tries) {
    if (soldePoints >= n.seuilPoints) res = n;
  }
  return res;
}
