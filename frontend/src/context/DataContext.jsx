import { createContext, useContext, useEffect, useState } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';
import { NIVEAUX, niveauPour, couponDisponible } from '../data/mockData';

// Données chargées depuis l'API Laravel. Les noms camelCase restent identiques
// à ceux utilisés par les pages React.
const DataContext = createContext(null);

const EMPTY = {
  clients: [], cartes: [], recompenses: [], niveaux: [],
  achats: [], echanges: [], coupons: [], offresCoupons: [],
};

const str = (v) => (v == null ? '' : String(v).slice(0, 10));

const mapNiveau = (n) => n ? ({
  id: n.id,
  nom: n.nom,
  seuilPoints: Number(n.seuil_points ?? n.seuilPoints ?? 0),
  tauxBonus: Number(n.taux_bonus ?? n.tauxBonus ?? 0),
}) : null;

const mapCarte = (c) => c ? ({
  id: c.id,
  clientId: c.client_id ?? c.clientId,
  numero: c.numero,
  soldePoints: Number(c.solde_points ?? c.soldePoints ?? 0),
  statut: c.statut,
  dateCreation: str(c.date_creation ?? c.dateCreation),
  niveau: mapNiveau(c.niveau),
}) : null;

const mapClient = (c) => ({
  id: c.id,
  nom: c.nom,
  email: c.email,
  telephone: c.telephone || '',
  dateInscription: str(c.date_inscription),
  carte: mapCarte(c.carte),
});

const mapRecompense = (r) => ({
  id: r.id,
  nom: r.nom,
  description: r.description || '',
  coutPoints: Number(r.cout_points ?? r.coutPoints ?? 0),
  stock: Number(r.stock ?? 0),
  actif: Boolean(r.actif),
});

const mapAchat = (a) => ({
  id: a.id,
  carteId: a.carte_id ?? a.carteId,
  montant: Number(a.montant ?? 0),
  pointsGagnes: Number(a.points_gagnes ?? a.pointsGagnes ?? 0),
  date: a.date_achat ?? a.date,
  caissier: a.caissier || 'Caissier',
  remise: Number(a.remise ?? 0),
  couponId: a.coupon?.id ?? a.coupon_id ?? null,
});

const mapEchange = (e) => ({
  id: e.id,
  carteId: e.carte_id ?? e.carteId,
  recompenseId: e.recompense_id ?? e.recompenseId,
  pointsUtilises: Number(e.points_utilises ?? e.pointsUtilises ?? 0),
  date: e.date_echange ?? e.date,
  statut: e.statut || 'Reçu',
});

const mapCoupon = (c) => ({
  id: c.id,
  code: c.code,
  typeRemise: c.type_remise ?? c.typeRemise,
  valeur: Number(c.valeur ?? 0),
  coutPoints: Number(c.cout_points ?? c.coutPoints ?? 0),
  carteId: c.carte_id ?? c.carteId ?? null,
  dateExpiration: str(c.date_expiration ?? c.dateExpiration),
  actif: Boolean(c.actif),
  utilise: Boolean(c.utilise),
  disponible: Boolean(c.disponible),
  libelle: c.libelle,
  dureeValiditeJours: Number(c.duree_validite_jours ?? 30),
});

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [data, setData] = useState(EMPTY);

  const loadData = async () => {
    if (!user) {
      setData(EMPTY);
      return;
    }

    const non = Promise.resolve({ ok: false });
    const demandes = [
      user.role === 'client' ? non : api('/clients'),
      user.role === 'client' ? non : api('/cartes'),
      api('/recompenses'), api('/niveaux'),
      user.role === 'client' ? non : api('/achats'),
      user.role === 'client' ? non : api('/echanges'),
      api('/coupons/offres'),
      user.role === 'client' ? api('/coupons/mes-coupons') : api('/coupons'),
    ];

    const [clients, cartes, recs, niv, achats, echanges, offres, coupons] = await Promise.all(demandes);
    const mesDonnees = user.role === 'client' ? await api('/moi/donnees') : null;
    const moi = mesDonnees?.ok ? mesDonnees.data.data : null;

    // Un client n'a pas accès à /clients : on reconstruit son profil
    // depuis /moi/donnees (solde et date d'inscription à jour).
    let listeClients = clients.ok ? clients.data.data.map(mapClient) : [];
    if (user.role === 'client') {
      listeClients = [{
        id: moi?.client?.id ?? user.client_id,
        nom: moi?.client?.nom ?? user.nom,
        email: moi?.client?.email ?? user.email,
        telephone: moi?.client?.telephone ?? user.telephone ?? '',
        dateInscription: str(moi?.client?.date_inscription),
        carte: mapCarte(moi?.carte ?? user.carte),
      }];
    }

    setData({
      clients: listeClients,
      cartes: user.role === 'client'
        ? (moi?.carte ? [mapCarte(moi.carte)] : (user.carte ? [mapCarte(user.carte)] : []))
        : (cartes.ok ? cartes.data.data.map(mapCarte) : []),
      recompenses: recs.ok ? recs.data.data.map(mapRecompense) : [],
      niveaux: niv.ok ? niv.data.data.map(mapNiveau) : [],
      achats: user.role === 'client' && moi
        ? (moi.achats || []).map((a) => mapAchat({ ...a, carte_id: moi.carte.id }))
        : (achats.ok ? achats.data.data.map(mapAchat) : []),
      echanges: user.role === 'client' && moi
        ? (moi.echanges || []).map((e) => mapEchange({ ...e, carte_id: moi.carte.id }))
        : (echanges.ok ? echanges.data.data.map(mapEchange) : []),
      offresCoupons: offres.ok ? offres.data.data.map(mapCoupon) : [],
      coupons: coupons.ok ? coupons.data.data.map(mapCoupon) : [],
    });
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  const refresh = async () => { await loadData(); };

  // ---------- Helpers de lecture ----------
  const getClient = (id) => data.clients.find((c) => c.id === id);
  const getRecompense = (id) => data.recompenses.find((r) => r.id === id);
  const getNiveau = (soldePoints) =>
    niveauPour(soldePoints, data.niveaux.length ? data.niveaux : NIVEAUX);
  const getCarteClient = (email) => {
    const client = data.clients.find(
      (c) => String(c.email).toLowerCase() === String(email).toLowerCase()
    );
    return { client, carte: client?.carte || null };
  };
  const getCouponsCarte = (carteId) =>
    data.coupons.filter((c) => c.carteId === carteId && couponDisponible(c));

  // ---------- Opérations API ----------
  const send = async (method, path, body) => {
    const res = await api(path, { method, body });
    if (!res.ok) {
      return { ok: false, message: res.data.message || "Erreur lors de l'opération." };
    }
    await refresh();
    return { ok: true, data: res.data.data ?? res.data };
  };

  const addClient = async (form) => {
    const res = await send('POST', '/clients', {
      nom: form.nom, email: form.email, telephone: form.telephone,
    });
    if (!res.ok) return res;
    const client = mapClient(res.data);
    return { ok: true, carte: client.carte, client };
  };
  const updateClient = (id, patch) => send('PUT', `/clients/${id}`, patch);
  const deleteClient = (id) => send('DELETE', `/clients/${id}`);

  const addCarte = async (form) => {
    const res = await send('POST', '/cartes', {
      client_id: Number(form.clientId), solde_points: form.soldePoints,
    });
    return res.ok ? { ok: true, carte: mapCarte(res.data) } : res;
  };
  const updateCarte = (id, patch) =>
    send('PUT', `/cartes/${id}`, {
      solde_points: patch.soldePoints, statut: patch.statut,
    });
  const deleteCarte = (id) => send('DELETE', `/cartes/${id}`);

  const addRecompense = (form) => send('POST', '/recompenses', {
    nom: form.nom, description: form.description,
    cout_points: Number(form.coutPoints), stock: Number(form.stock),
  });
  const updateRecompense = (id, patch) => send('PUT', `/recompenses/${id}`, {
    nom: patch.nom, description: patch.description,
    cout_points: patch.coutPoints !== undefined ? Number(patch.coutPoints) : undefined,
    stock: patch.stock !== undefined ? Number(patch.stock) : undefined,
    actif: patch.actif,
  });
  const deleteRecompense = (id) => send('DELETE', `/recompenses/${id}`);

  const addNiveau = (form) => send('POST', '/niveaux', {
    nom: form.nom,
    seuil_points: Number(form.seuilPoints),
    taux_bonus: Number(form.tauxBonus),
  });
  const updateNiveau = (id, patch) => send('PUT', `/niveaux/${id}`, {
    nom: patch.nom,
    seuil_points: patch.seuilPoints !== undefined ? Number(patch.seuilPoints) : undefined,
    taux_bonus: patch.tauxBonus !== undefined ? Number(patch.tauxBonus) : undefined,
  });
  const deleteNiveau = (id) => send('DELETE', `/niveaux/${id}`);

  /** Enregistrement d'un achat (coupon optionnel) via l'API. */
  const addAchat = async ({ carteId, montant, couponId = null }) => {
    const res = await api('/achats', {
      method: 'POST',
      body: {
        carte_id: Number(carteId),
        montant: Number(montant),
        ...(couponId ? { coupon_id: Number(couponId) } : {}),
      },
    });
    if (!res.ok) return { ok: false, message: res.data.message || "Achat impossible." };

    await refresh();
    const d = res.data.data;
    return {
      ok: true,
      points: d.points_gagnes,
      ancienSolde: d.ancien_solde,
      nouveauSolde: d.nouveau_solde,
      niveau: mapNiveau(d.niveau),
      remise: d.remise,
      montantInitial: d.montant_initial,
      montantFinal: d.montant_final,
      coupon: d.coupon,
      achat: d.achat,
      message: res.data.message,
    };
  };

  /** Échange de points via l'API. */
  const addEchange = async ({ carteId, recompenseId }) => {
    const res = await api('/echanges', {
      method: 'POST',
      body: { carte_id: Number(carteId), recompense_id: Number(recompenseId) },
    });
    if (!res.ok) return { ok: false, message: res.data.message || "Échange impossible." };
    await refresh();
    return { ok: true, message: res.data.message || 'Échange réussi.' };
  };

  /** Achat d'un coupon avec les points du client. */
  const acheterCoupon = async ({ offreId }) => {
    const res = await api('/coupons/acheter', {
      method: 'POST',
      body: { offre_id: Number(offreId) },
    });
    if (!res.ok) return { ok: false, message: res.data.message || "Achat impossible." };
    await refresh();
    return {
      ok: true,
      coupon: mapCoupon(res.data.data.coupon),
      nouveauSolde: res.data.data.nouveau_solde,
      message: res.data.message,
    };
  };

  const value = {
    data, refresh,
    getClient, getRecompense, getNiveau, getCarteClient, getCouponsCarte,
    addClient, updateClient, deleteClient,
    addCarte, updateCarte, deleteCarte,
    addRecompense, updateRecompense, deleteRecompense,
    addNiveau, updateNiveau, deleteNiveau,
    addAchat, addEchange, acheterCoupon,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
