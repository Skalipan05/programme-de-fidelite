# Frontend — Programme de Fidélité (React)

Interface web de l'application de fidélité : espaces client, caissier et administrateur.

## Démarrage

```bash
npm install
npm start        # http://localhost:3000
```

## Structure

```
src/
├── components/     # Layout, ProtectedRoute, StatCard, NiveauBadge
├── context/        # AuthContext (session), DataContext (données et CRUD)
├── data/           # Données de démonstration + règles métier (points, niveaux)
├── pages/          # Pages client, caissier et administrateur
├── utils/          # Export PDF (jsPDF + autoTable) et Excel (SheetJS)
├── App.js          # Routage et protection par rôle
└── index.js        # Point d'entrée
```

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | admin@fidelite.ma | admin123 |
| Caissier | caissier@fidelite.ma | caisse123 |
| Client | hamza@email.com | client123 |

## Notes

- Les données sont actuellement persistées dans le navigateur (`localStorage` / `sessionStorage`).
- La connexion à l'API Laravel (`backend/`) est réalisée dans une étape ultérieure : seules les
  fonctions de `AuthContext` et `DataContext` changent, les pages restent identiques.
