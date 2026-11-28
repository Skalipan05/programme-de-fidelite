import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { calculerPoints, niveauPour, calculerRemise, couponDisponible } from '../data/mockData';
import {
  CLIENTS, CARTES, RECOMPENSES, NIVEAUX, ACHATS, ECHANGES, COUPONS, OFFRES_COUPONS,
} from '../data/mockData';

// Base de données "mock" locale (localStorage) :
// mêmes entités / relations que le modèle de données UML (CLIENTS, CARTES, NIVEAUX,
// RECOMPENSES, ACHATS, ECHANGES, RECOMPENSES…). Sera remplacée par les requêtes API
// de Laravel (fetch vers /api/…) à l'étape backend.

const DataContext = createContext(null);

const STORAGE_KEY = 'pf_data_v2';

const seed = () => ({
  clients: CLIENTS,
  cartes: CARTES,
  recompenses: RECOMPENSES,
  niveaux: NIVEAUX,
  achats: ACHATS,
  echanges: ECHANGES,
  coupons: COUPONS,
  offresCoupons: OFFRES_COUPONS,
});

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw);
      const base = seed();
      // Fusion : les anciennes données sauvegardées n'ont pas encore de coupons.
      return {
        ...base,
        ...stored,
        coupons: stored.coupons ?? base.coupons,
        offresCoupons: stored.offresCoupons ?? base.offresCoupons,
      };
    }
  } catch {
    /* ignore */
  }
  return seed();
}

export function DataProvider({ children }) {
  const [data, setData] = useState(load);
  const skipPersist = useRef(false);

  useEffect(() => {
    if (skipPersist.current) {
      skipPersist.current = false;
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  // Synchronisation entre onglets : un coupon acheté par le client
  // apparaît immédiatement chez le caissier sans recharger la page.
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const incoming = JSON.parse(event.newValue);
        const base = seed();
        skipPersist.current = true;
        setData({ ...base, ...incoming });
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const nextId = (arr) => arr.reduce((m, o) => Math.max(m, o.id), 0) + 1;

  // ---------- Helpers de lecture ----------
  const getClient = (id) => data.clients.find((c) => c.id === id);
  const getRecompense = (id) => data.recompenses.find((r) => r.id === id);
  const getNiveau = (soldePoints) => niveauPour(soldePoints, data.niveaux);
  const getCarteClient = (email) => {
    const client = data.clients.find((c) => c.email === String(email).toLowerCase());
    const carte = client ? data.cartes.find((x) => x.clientId === client.id) : null;
    return { client, carte };
  };
  const getCouponsCarte = (carteId) =>
    (data.coupons || []).filter((c) => c.carteId === carteId && couponDisponible(c));

  // ---------- Clients (CRUD) ----------
  const addClient = ({ nom, email, telephone }) => {
    const today = new Date().toISOString().slice(0, 10);
    const client = {
      id: nextId(data.clients),
      nom: nom.trim(),
      email: String(email).trim().toLowerCase(),
      telephone: (telephone || '').trim(),
      dateInscription: today,
    };
    const carte = {
      id: nextId(data.cartes),
      clientId: client.id,
      numero: `FID-${String(client.id).padStart(6, '0')}`,
      soldePoints: 0,
      statut: 'active',
      dateCreation: today,
    };
    setData((d) => ({ ...d, clients: [...d.clients, client], cartes: [...d.cartes, carte] }));
    return carte;
  };

  const updateClient = (id, patch) =>
    setData((d) => ({ ...d, clients: d.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  const deleteClient = (id) => {
    const carte = data.cartes.find((c) => c.clientId === id);
    setData((d) => ({
      ...d,
      clients: d.clients.filter((c) => c.id !== id),
      cartes: d.cartes.filter((c) => c.clientId !== id),
      achats: carte ? d.achats.filter((a) => a.carteId !== carte.id) : d.achats,
      echanges: carte ? d.echanges.filter((e) => e.carteId !== carte.id) : d.echanges,
    }));
  };

  // ---------- Cartes (CRUD) ----------
  const addCarte = ({ clientId, soldePoints = 0 }) => {
    const today = new Date().toISOString().slice(0, 10);
    const carte = {
      id: nextId(data.cartes),
      clientId,
      numero: `FID-${String(nextId(data.cartes)).padStart(6, '0')}`,
      soldePoints: Number(soldePoints) || 0,
      statut: 'active',
      dateCreation: today,
    };
    setData((d) => ({ ...d, cartes: [...d.cartes, carte] }));
    return carte;
  };

  const updateCarte = (id, patch) =>
    setData((d) => ({ ...d, cartes: d.cartes.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  const deleteCarte = (id) =>
    setData((d) => ({
      ...d,
      cartes: d.cartes.filter((c) => c.id !== id),
      achats: d.achats.filter((a) => a.carteId !== id),
      echanges: d.echanges.filter((e) => e.carteId !== id),
    }));

  // ---------- Récompenses (CRUD) ----------
  const addRecompense = ({ nom, description, coutPoints, stock }) => {
    const rec = {
      id: nextId(data.recompenses),
      nom: nom.trim(),
      description: (description || '').trim(),
      coutPoints: Number(coutPoints) || 0,
      stock: Number(stock) || 0,
      actif: true,
    };
    setData((d) => ({ ...d, recompenses: [...d.recompenses, rec] }));
    return rec;
  };

  const updateRecompense = (id, patch) =>
    setData((d) => ({ ...d, recompenses: d.recompenses.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  const deleteRecompense = (id) =>
    setData((d) => ({
      ...d,
      recompenses: d.recompenses.filter((r) => r.id !== id),
      echanges: d.echanges.filter((e) => e.recompenseId !== id),
    }));

  // ---------- Niveaux (CRUD) ----------
  const addNiveau = ({ nom, seuilPoints, tauxBonus }) => {
    const niveau = {
      id: nextId(data.niveaux),
      nom: nom.trim(),
      seuilPoints: Number(seuilPoints) || 0,
      tauxBonus: Number(tauxBonus) || 0,
    };
    setData((d) => ({ ...d, niveaux: [...d.niveaux, niveau] }));
    return niveau;
  };

  const updateNiveau = (id, patch) =>
    setData((d) => ({ ...d, niveaux: d.niveaux.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));

  const deleteNiveau = (id) =>
    setData((d) => ({ ...d, niveaux: d.niveaux.filter((n) => n.id !== id) }));

  // ---------- Coupons (achetés avec des points) ----------
  const acheterCoupon = ({ offreId, email }) => {
    const { carte } = getCarteClient(email);
    if (!carte) return { ok: false, message: 'Aucune carte de fidélité associée à ce compte.' };

    const offre = (data.offresCoupons || []).find((o) => o.id === Number(offreId) && o.actif);
    if (!offre) return { ok: false, message: 'Offre introuvable ou désactivée.' };

    if (carte.soldePoints < offre.coutPoints) {
      return {
        ok: false,
        message: `Solde insuffisant (il vous manque ${offre.coutPoints - carte.soldePoints} points).`,
      };
    }

    const expiration = new Date(Date.now() + offre.dureeValiditeJours * 86400000)
      .toISOString()
      .slice(0, 10);
    const coupon = {
      // ID فريد حتى مع عدة مشتريات متتالية في نفس اللحظة
      id: Date.now() + Math.floor(Math.random() * 10000),
      code: `COUP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      typeRemise: offre.typeRemise,
      valeur: offre.valeur,
      coutPoints: offre.coutPoints,
      carteId: carte.id,
      dateExpiration: expiration,
      actif: true,
      utilise: false,
      dateAchat: new Date().toISOString(),
    };
    const nouveauSolde = carte.soldePoints - offre.coutPoints;

    setData((d) => ({
      ...d,
      coupons: [...d.coupons, coupon],
      cartes: d.cartes.map((c) =>
        c.id === carte.id ? { ...c, soldePoints: nouveauSolde } : c
      ),
    }));

    return { ok: true, coupon, nouveauSolde };
  };

  // ---------- Opérations métier (same as sequence diagrams) ----------

  /** Diagramme de séquence : "enregistrer un achat" (avec coupon optionnel) */
  const addAchat = ({ carteId, montant, caissier = 'Caissier', couponId = null }) => {
    const carte = data.cartes.find((c) => c.id === carteId && c.statut === 'active');
    if (!carte) return { ok: false, message: 'Carte introuvable ou inactive.' };
    const m = parseFloat(montant);
    if (!m || m <= 0) return { ok: false, message: 'Veuillez saisir un montant valide.' };

    let coupon = null;
    if (couponId) {
      coupon = data.coupons.find(
        (c) => c.id === Number(couponId) && c.carteId === carteId && couponDisponible(c)
      );
      if (!coupon) return { ok: false, message: 'Coupon invalide, déjà utilisé ou expiré.' };
    }

    const remise = calculerRemise(coupon, m);
    const montantFinal = Math.round((m - remise) * 100) / 100;
    const niveau = getNiveau(carte.soldePoints);
    const points = calculerPoints(montantFinal, niveau.tauxBonus);
    if (points <= 0) return { ok: false, message: 'Montant trop faible après remise (10 DH minimum).' };

    const achat = {
      id: nextId(data.achats),
      carteId,
      montant: montantFinal,
      montantInitial: m,
      remise,
      couponId: coupon?.id || null,
      pointsGagnes: points,
      caissier,
      date: new Date().toISOString(),
    };
    const nouveauSolde = carte.soldePoints + points;

    setData((d) => ({
      ...d,
      achats: [...d.achats, achat],
      cartes: d.cartes.map((c) => (c.id === carteId ? { ...c, soldePoints: nouveauSolde } : c)),
      coupons: coupon
        ? d.coupons.map((c) => (c.id === coupon.id ? { ...c, utilise: true } : c))
        : d.coupons,
    }));

    return {
      ok: true,
      points,
      ancienSolde: carte.soldePoints,
      nouveauSolde,
      niveau: getNiveau(nouveauSolde),
      remise,
      montantInitial: m,
      montantFinal,
      coupon,
    };
  };

  /** Diagramme de séquence : "échanger des points" (alt : solde/stock or 422) */
  const addEchange = ({ carteId, recompenseId }) => {
    const carte = data.cartes.find((c) => c.id === carteId);
    const rec = data.recompenses.find((r) => r.id === recompenseId);
    if (!carte || !rec) return { ok: false, message: 'Données introuvables.' };
    if (!rec.actif) return { ok: false, message: 'Cette récompense est désactivée.' };
    if (carte.soldePoints < rec.coutPoints) {
      return {
        ok: false,
        message: `Solde insuffisant (il vous manque ${rec.coutPoints - carte.soldePoints} points).`,
      };
    }
    if (rec.stock <= 0) return { ok: false, message: 'Stock épuisé pour cette récompense.' };

    const echange = {
      id: nextId(data.echanges),
      carteId,
      recompenseId,
      pointsUtilises: rec.coutPoints,
      statut: 'Reçu',
      date: new Date().toISOString(),
    };

    setData((d) => ({
      ...d,
      echanges: [...d.echanges, echange],
      cartes: d.cartes.map((c) => (c.id === carteId ? { ...c, soldePoints: c.soldePoints - rec.coutPoints } : c)),
      recompenses: d.recompenses.map((r) => (r.id === recompenseId ? { ...r, stock: r.stock - 1 } : r)),
    }));

    return { ok: true, message: `Échange réussi : « ${rec.nom} » pour ${rec.coutPoints} points !` };
  };

  const value = {
    data,
    getClient,
    getRecompense,
    getNiveau,
    getCarteClient,
    getCouponsCarte,
    acheterCoupon,
    addClient,
    updateClient,
    deleteClient,
    addCarte,
    updateCarte,
    deleteCarte,
    addRecompense,
    updateRecompense,
    deleteRecompense,
    addNiveau,
    updateNiveau,
    deleteNiveau,
    addAchat,
    addEchange,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
