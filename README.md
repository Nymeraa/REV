# Rêves en Feuilles - Logiciel de Gestion

Logiciel de gestion de stock et de rentabilité pour la marque "Rêves en Feuilles".
Remplace le système Google Sheets.

## Fonctionnalités
- Gestion Inventaire (Ingrédients, Sachets, Accessoires, Cartons)
- Gestion Recettes et Packs
- Saisie des Commandes (Ventes)
- Calcul automatique de la consommation de stock (avec perte fixe de 0.25g)
- Calcul automatique du Profit Net (incluant URSSAF, Shopify, Shipping, COGS)
- Alertes de Stock

## Installation

1. Pré-requis : Node.js 18+, NPM.
2. Installer les dépendances :
   ```bash
   npm install
   ```
3. Initialiser la Base de Données (SQLite) :
   ```bash
   npx prisma migrate dev --name init
   ```
4. Peupler avec des données d'exemple (Seed) :
   ```bash
   export DATABASE_URL="file:./dev.db"
   npx tsx prisma/seed.ts
   ```

## Lancement

Lancer le serveur de développement :
```bash
npm run dev
```
Accéder à l'application sur [http://localhost:3000](http://localhost:3000).

## Pages Principales

- **Dashboard** : `/dashboard` (Vue d'ensemble, Alertes)
- **Nouvelle Vente** : `/sales/new` (Saisie d'une commande)
- **Inventaire** : `/inventory` (État des stocks Ingrédients & Sachets)
- **Recettes** : `/recipes` (Liste des recettes)

## Tests et Vérification

### Tests Unitaires (Logique Métier)
Exécuter les tests Vitest pour valider les calculs (perte, profit) :
```bash
npm test
```

### Script de Validation Scénario Réel
Simule une commande complexe et affiche le détail des calculs (COGS, Perte, Fees) :
```bash
npx tsx scripts/validate-scenario.ts
```
