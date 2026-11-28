# Programme de Fidélité

Application web de gestion d'un programme de fidélité client : cumul de points lors des achats, progression dans six niveaux (Bronze, Argent, Or, Platine, Diamant, Master), échange de points contre des récompenses et des coupons, tableau de bord et exports PDF/Excel.

Projet du module **Programmation Web Dynamique — S5 IL** (Faculté des Sciences Agadir, Université Ibn Zohr) — **sujet n°31**.

## Structure du dépôt

```
programme-de-fidelite/
├── frontend/                  # Application React (SPA)
│   ├── public/
│   ├── src/
│   │   ├── components/        # Layout, ProtectedRoute, StatCard, NiveauBadge
│   │   ├── context/           # AuthContext, DataContext
│   │   ├── data/              # Données de démonstration et règles métier
│   │   ├── pages/             # Espaces client, caissier, administrateur
│   │   └── utils/             # Export PDF (jsPDF) et Excel (SheetJS)
│   └── package.json
├── backend/                   # API REST Laravel 12
│   ├── app/Http/Controllers/  # Auth, Clients, Cartes, Achats, Échanges, Stats
│   ├── app/Http/Middleware/   # Contrôle d'accès par rôle
│   ├── app/Models/            # Modèles Eloquent et relations
│   ├── database/migrations/   # 11 tables du modèle de données
│   ├── database/seeders/      # Jeu de données de démonstration
│   └── routes/api.php         # Routes de l'API
├── diagrammes-uml/            # 7 diagrammes StarUML (.mdj)
└── README.md
```

## Technologies

| Couche | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Context API, jsPDF, SheetJS |
| Backend | Laravel 12, PHP 8.2+, Eloquent ORM, Laravel Sanctum |
| Base de données | MySQL / MariaDB (11 tables relationnelles) |
| Outils | Git, GitHub, StarUML, Postman, XAMPP |

## Prérequis

- Node.js 20+ et npm
- PHP 8.2+ et Composer
- MySQL ou MariaDB (XAMPP)
- Git

## Installation

### 1. Backend Laravel

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate

# Créer la base puis renseigner .env (DB_DATABASE=programme_fidelite)
php artisan migrate --seed
php artisan serve        # http://localhost:8000
```

### 2. Frontend React

```bash
cd frontend
npm install
npm start                # http://localhost:3000
```

## Comptes de démonstration

| Rôle | E-mail | Mot de passe | Espace |
|---|---|---|---|
| Administrateur | admin@fidelite.ma | admin123 | `/admin` |
| Caissier | caissier@fidelite.ma | caisse123 | `/caisse` |
| Client | hamza@email.com | client123 | `/client` |

## Règles de gestion

1. Chaque tranche de **10 DH** dépensée rapporte **1 point** de base.
2. Le bonus dépend du niveau : **Bronze 0 %**, **Argent 5 %**, **Or 10 %**, **Platine 15 %**, **Diamant 20 %**, **Master 25 %**.
3. Les niveaux sont déterminés par le solde de points : **0**, **200**, **500**, **1000**, **2000** et **5000** points.
4. Points gagnés = `arrondi(⌊montant / 10⌋ × (1 + bonus / 100))`.
5. Un échange exige une récompense active, un solde suffisant et un stock positif.
6. Un coupon s'utilise une seule fois et possède une date d'expiration.
7. Chaque client possède une carte unique au format `FID-XXXXXX`.
8. L'accès aux fonctionnalités dépend du rôle de l'utilisateur connecté.

## API REST

Authentification par jeton (Laravel Sanctum) : `Authorization: Bearer <token>`.

| Méthode | URI | Action | Accès |
|---|---|---|---|
| POST | `/api/register` | Inscription d'un client | Public |
| POST | `/api/login` | Connexion et génération du jeton | Public |
| POST | `/api/logout` | Déconnexion | Authentifié |
| GET | `/api/me` | Profil de l'utilisateur connecté | Authentifié |
| GET | `/api/moi/donnees` | Tableau de bord du client | Client |
| GET | `/api/clients` | Liste / recherche des clients | Caissier, Admin |
| POST | `/api/clients` | Créer un client et sa carte | Admin |
| PUT | `/api/clients/{id}` | Modifier un client | Admin |
| DELETE | `/api/clients/{id}` | Supprimer un client | Admin |
| GET | `/api/cartes` | Liste des cartes | Caissier, Admin |
| POST | `/api/achats` | Enregistrer un achat | Caissier, Admin |
| GET | `/api/achats` | Historique des achats | Authentifié |
| POST | `/api/echanges` | Échanger des points | Client |
| GET | `/api/echanges` | Historique des échanges | Authentifié |
| GET | `/api/recompenses` | Catalogue des récompenses | Authentifié |
| GET | `/api/niveaux` | Liste des niveaux | Authentifié |
| GET | `/api/stats` | Statistiques du tableau de bord | Admin |

Codes utilisés : `200` succès, `201` création, `401` non authentifié / mot de passe incorrect, `403` rôle insuffisant, `404` e-mail inconnu, `422` validation ou règle métier non respectée.

## Modélisation UML

Les sept diagrammes StarUML sont fournis dans `diagrammes-uml/` :

- `use_case_fidelite.mdj` — cas d'utilisation
- `diagramme_classes.mdj` — classes
- `modele_donnees.mdj` — modèle de données (ERD)
- `sequence_connexion.mdj` — séquence : connexion
- `sequence_achat.mdj` — séquence : enregistrer un achat
- `sequence_echange_points.mdj` — séquence : échanger des points
- `sequence_recompense.mdj` — séquence : ajouter une récompense

## Auteurs

- **HAMZA DIDOUCH** (projet réalisé individuellement, compte GitHub `Skalipan05`)

Année universitaire **2026 – 2027**.
