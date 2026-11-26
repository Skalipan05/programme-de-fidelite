import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/** niveau courant d'une carte, même logique que la caisse / dashboard */
function niveauPour(solde, niveaux) {
  const qualifies = niveaux
    .filter((n) => n.seuilPoints <= solde)
    .sort((a, b) => b.seuilPoints - a.seuilPoints);
  return qualifies[0];
}

/** ------- export PDF du tableau de bord ------- */
export function exportStatsPDF(data) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Programme de Fidélité', 40, 50);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Rapport du tableau de bord — administrateur', 40, 70);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(
    `Généré le ${new Date().toLocaleString('fr-FR')} par l'administrateur`,
    40,
    86,
  );
  doc.setTextColor(0);

  const cartesActives = data.cartes.filter((c) => c.statut === 'active').length;
  const pointsDistribues = data.achats.reduce((s, a) => s + a.pointsGagnes, 0);
  const pointsDepenses = data.echanges.reduce((s, e) => s + e.pointsUtilises, 0);
  const soldeTotal = data.cartes.reduce((s, c) => s + c.soldePoints, 0);

  // 1. chiffres clés
  autoTable(doc, {
    startY: 110,
    head: [['Chiffres clés', 'Valeur']],
    body: [
      ['Clients inscrits', String(data.clients.length)],
      ['Cartes actives', String(cartesActives)],
      ['Achats enregistrés', String(data.achats.length)],
      ['Points distribués', String(pointsDistribues)],
      ['Points dépensés', String(pointsDepenses)],
      ['Solde total des cartes', `${soldeTotal} pts`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [55, 106, 244] },
    styles: { fontSize: 10 },
  });

  // 2. répartition des niveaux
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 24,
    head: [['Niveau', 'Seuil', 'Bonus', 'Cartes']],
    body: data.niveaux.map((n) => {
      const nb = data.cartes.filter(
        (c) => niveauPour(c.soldePoints, data.niveaux)?.id === n.id,
      ).length;
      return [n.nom, `${n.seuilPoints} pts`, `${n.tauxBonus}%`, String(nb)];
    }),
    headStyles: { fillColor: [55, 106, 244] },
    styles: { fontSize: 10 },
  });

  // 3. derniers achats
  const derniersAchats = [...data.achats]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 24,
    head: [['Date', 'Client', 'Carte', 'Montant', 'Points']],
    body: derniersAchats.map((a) => {
      const carte = data.cartes.find((c) => c.id === a.carteId);
      const client = data.clients.find((x) => x.id === carte?.clientId);
      return [
        new Date(a.date).toLocaleString('fr-FR'),
        client?.nom || '—',
        carte?.numero || '—',
        `${Number(a.montant).toFixed(2)} DH`,
        `+${a.pointsGagnes}`,
      ];
    }),
    headStyles: { fillColor: [55, 106, 244] },
    styles: { fontSize: 10 },
  });

  // récompenses les plus échangées
  const counts = {};
  for (const e of data.echanges) counts[e.recompenseId] = (counts[e.recompenseId] || 0) + 1;
  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([rid, n]) => {
      const r = data.recompenses.find((x) => x.id === Number(rid));
      return [r?.nom || '—', String(n)];
    });
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 24,
    head: [['Récompense la plus échangée', 'Nombre']],
    body: top.length ? top : [['Aucun échange', '0']],
    headStyles: { fillColor: [55, 106, 244] },
    styles: { fontSize: 10 },
  });

  doc.save(`rapport-fidelite-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** ------- export Excel (.xlsx) du tableau de bord ------- */
export function exportStatsExcel(data) {
  const wb = XLSX.utils.book_new();

  // feuille 1 : statistiques
  const cartesActives = data.cartes.filter((c) => c.statut === 'active').length;
  const pointsDistribues = data.achats.reduce((s, a) => s + a.pointsGagnes, 0);
  const pointsDepenses = data.echanges.reduce((s, e) => s + e.pointsUtilises, 0);
  const soldeTotal = data.cartes.reduce((s, c) => s + c.soldePoints, 0);
  const stats = XLSX.utils.aoa_to_sheet([
    ['Indicateur', 'Valeur'],
    ['Clients inscrits', data.clients.length],
    ['Cartes actives', cartesActives],
    ['Achats enregistrés', data.achats.length],
    ['Points distribués', pointsDistribues],
    ['Points dépensés', pointsDepenses],
    ['Solde total', soldeTotal],
    ['Généré le', new Date().toLocaleString('fr-FR')],
  ]);
  XLSX.utils.book_append_sheet(wb, stats, 'Statistiques');

  // feuille 2 : Clients / cartes / niveaux
  const rowsClients = [
    ['Client', 'Email', 'Carte', 'Solde (pts)', 'Niveau'],
    ...data.clients.map((cl) => {
      const carte = data.cartes.find((c) => c.clientId === cl.id);
      const niveau = carte ? niveauPour(carte.soldePoints, data.niveaux) : null;
      return [cl.nom, cl.email, carte?.numero || '—', carte?.soldePoints ?? 0, niveau?.nom || '—'];
    }),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(rowsClients),
    'Clients',
  );

  // feuille 3 : achats
  const rowsAchats = [
    ['Date', 'Client', 'Carte', 'Montant (DH)', 'Points gagnés'],
    ...[...data.achats]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map((a) => {
        const carte = data.cartes.find((c) => c.id === a.carteId);
        const client = data.clients.find((x) => x.id === carte?.clientId);
        return [
          new Date(a.date).toLocaleString('fr-FR'),
          client?.nom || '—',
          carte?.numero || '—',
          Number(a.montant),
          a.pointsGagnes,
        ];
      }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rowsAchats), 'Achats');

  // feuille 4 : échanges
  const rowsEch = [
    ['Date', 'Client', 'Carte', 'Récompense', 'Points utilisés', 'Statut'],
    ...data.echanges.map((e) => {
      const carte = data.cartes.find((c) => c.id === e.carteId);
      const client = data.clients.find((x) => x.id === carte?.clientId);
      const r = data.recompenses.find((x) => x.id === e.recompenseId);
      return [
        new Date(e.date).toLocaleString('fr-FR'),
        client?.nom || '—',
        carte?.numero || '—',
        r?.nom || '—',
        e.pointsUtilises,
        e.statut || '—',
      ];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rowsEch), 'Échanges');

  XLSX.writeFile(wb, `rapport-fidelite-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
