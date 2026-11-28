# Backend — Programme de Fidélité (Laravel 12)

API REST de l'application de fidélité : authentification par jeton (Sanctum), CRUD, achats, échanges de points, statistiques.

## Installation

```bash
composer install
cp .env.example .env
php artisan key:generate

# Base MySQL : créer « programme_fidelite », puis vérifier .env
php artisan migrate --seed
php artisan serve        # http://localhost:8000
```

## Organisation

```
app/Http/Controllers/    Auth, Client, Carte, Niveau, Recompense, Achat, Echange, Stats
app/Http/Middleware/     EnsureRole (contrôle d'accès par rôle)
app/Models/              Modèles Eloquent et relations
database/migrations/     11 tables du modèle de données
database/seeders/        Données de démonstration (comptes, cartes, achats)
routes/api.php           Routes de l'API
```

## Règles métier

- 10 DH = 1 point de base, majoré du bonus du niveau (Bronze 0 %, Argent 5 %, Or 10 %, Platine 15 %, Diamant 20 %, Master 25 %).
- Les niveaux sont recalculés après chaque achat ou échange.
- Un achat ou un échange est exécuté dans une transaction (achat/échange + mouvement de points + solde + notification).
- Un échange vérifie la récompense active, le solde suffisant et le stock disponible.

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | admin@fidelite.ma | admin123 |
| Caissier | caissier@fidelite.ma | caisse123 |
| Client | hamza@email.com | client123 |
