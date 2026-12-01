# E-commerce Informatique

Plateforme e-commerce fullstack dédiée à la vente de produits informatiques : catalogue, panier, paiement sécurisé avec Stripe et suivi de commande.

- **Site en ligne** : https://ecommerce-it-firas.vercel.app
- **API en ligne** : https://ecommerce-api-firas.onrender.com/api/health
- **Dépôt** : https://github.com/mohamedfiraslaadhari/ecommerce-it
- **Auteur** : Mohamed Firas Laâdhari

> L'API est hébergée sur l'offre gratuite de Render : après quelques minutes d'inactivité, le premier appel peut prendre 30 à 60 secondes (réveil du service).

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Technologies](#technologies)
3. [Architecture](#architecture)
4. [Structure du projet](#structure-du-projet)
5. [Installation en local](#installation-en-local)
6. [Variables d'environnement](#variables-denvironnement)
7. [Scripts npm](#scripts-npm)
8. [API REST](#api-rest)
9. [Paiement Stripe et webhook](#paiement-stripe-et-webhook)
10. [Tests](#tests)
11. [Docker](#docker)
12. [CI/CD avec GitHub Actions](#cicd-avec-github-actions)
13. [Déploiement](#déploiement)
14. [Choix techniques et sécurité](#choix-techniques-et-sécurité)
15. [Limites et pistes d'amélioration](#limites-et-pistes-damélioration)

## Fonctionnalités

- Catalogue de 12 produits informatiques, avec recherche par nom et filtre par catégorie
- Panier persistant (enregistré en base) : ajout, modification des quantités, suppression, vidage
- Contrôle du stock à chaque ajout et à chaque changement de quantité
- Tunnel de paiement avec Stripe Elements (carte bancaire en mode test)
- Commande créée en statut `pending`, passée à `paid` par le webhook Stripe
- Page de confirmation qui attend la validation du webhook, puis vide le panier
- Tests automatisés (backend et frontend), conteneurs Docker et pipeline CI/CD

## Technologies

| Partie | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Axios, React Context, Stripe Elements |
| Backend | Node.js, Express, Mongoose, Helmet, CORS, Morgan, dotenv |
| Base de données | MongoDB Atlas |
| Paiement | Stripe (PaymentIntent, webhook, mode test) |
| Tests | Jest et Supertest (backend), Vitest et Testing Library (frontend) |
| DevOps | Docker, Docker Compose, GitHub Actions |
| Hébergement | Render (API), Vercel (frontend), MongoDB Atlas (données) |

## Architecture

Le projet est un **monorepo** composé de deux applications indépendantes : `backend` et `frontend`.

```mermaid
sequenceDiagram
    participant C as Client (navigateur)
    participant F as Frontend React (Vercel)
    participant B as Backend Express (Render)
    participant M as MongoDB Atlas
    participant S as Stripe

    C->>F: Ajoute un produit au panier
    F->>B: POST /api/cart/items
    B->>M: Enregistre le panier
    C->>F: Clique sur "Passer au paiement"
    F->>B: POST /api/orders/checkout
    B->>M: Crée la commande (pending)
    B->>S: Crée le PaymentIntent
    B-->>F: clientSecret
    C->>S: Saisit sa carte (Stripe Elements)
    S->>B: Webhook payment_intent.succeeded
    B->>M: Commande passée à paid
    F->>B: GET /api/orders/:id
    B-->>F: status = paid
```

Le backend suit une organisation en couches : **modèle** (forme des données), **contrôleur** (logique métier), **route** (adresse de l'API).

## Structure du projet

```
ecommerce-it/
├── .github/workflows/ci.yml     Pipeline GitHub Actions
├── backend/
│   ├── src/
│   │   ├── config/              Connexion MongoDB et client Stripe
│   │   ├── controllers/         Produits, panier, commandes, webhook
│   │   ├── models/              Product, Cart, Order, User (Mongoose)
│   │   ├── routes/              Routes Express
│   │   ├── app.js               Application Express (sans démarrage)
│   │   ├── server.js            Démarrage du serveur
│   │   └── seed.js              Remplissage de la base (12 produits)
│   ├── tests/                   Tests Jest et Supertest
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/          Header, ProductCard, PaymentForm
│   │   ├── context/             CartContext et CartProvider
│   │   ├── hooks/               useCart
│   │   ├── pages/               Catalogue, Panier, Paiement, Confirmation
│   │   ├── services/            Client Axios et appels à l'API
│   │   ├── types/               Types TypeScript
│   │   └── __tests__/           Tests Vitest et Testing Library
│   ├── Dockerfile et nginx.conf
│   └── vercel.json
├── docker-compose.yml
└── package.json                 Scripts du monorepo
```

## Installation en local

### Prérequis

- Node.js 18 ou plus (testé avec Node 22)
- Un compte [MongoDB Atlas](https://www.mongodb.com/atlas) (offre gratuite) avec un utilisateur de base et un accès réseau autorisé
- Un compte [Stripe](https://stripe.com) en mode test
- [Stripe CLI](https://docs.stripe.com/stripe-cli) pour tester le webhook en local (`npm install -g @stripe/cli`)

### Étapes

1. Récupérer le projet :

```bash
git clone https://github.com/mohamedfiraslaadhari/ecommerce-it.git
cd ecommerce-it
```

2. Installer toutes les dépendances :

```bash
npm run install:all
```

3. Créer les fichiers d'environnement (voir la section suivante) :

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Sous macOS ou Linux, remplacer `copy` par `cp` et `\` par `/`.

4. Remplir la base avec les produits d'exemple :

```bash
node backend/src/seed.js
```

5. Lancer le backend et le frontend ensemble :

```bash
npm run dev
```

- Frontend : http://localhost:5173
- Backend : http://localhost:5000

6. Dans un second terminal, lancer l'écoute du webhook Stripe, puis copier le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET` (fichier `backend/.env`) :

```bash
stripe login
stripe listen --events payment_intent.succeeded,payment_intent.payment_failed --forward-to localhost:5000/api/webhooks/stripe
```

## Variables d'environnement

**`backend/.env`**

| Variable | Rôle |
|---|---|
| `PORT` | Port du serveur (5000 en local, fourni par Render en ligne) |
| `CLIENT_URL` | Adresse du frontend autorisée par CORS |
| `MONGODB_URI` | Chaîne de connexion MongoDB Atlas |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe (mode test) |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature du webhook (`whsec_...`) |

**`frontend/.env`**

| Variable | Rôle |
|---|---|
| `VITE_API_URL` | Adresse de l'API, par exemple `http://localhost:5000/api` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Clé publiable Stripe (`pk_test_...`) |

Les fichiers `.env` ne sont jamais envoyés sur GitHub (`.gitignore`) : seuls les fichiers `.env.example`, sans valeur secrète, sont versionnés.

## Scripts npm

À lancer depuis la racine du projet.

| Commande | Action |
|---|---|
| `npm run install:all` | Installe les dépendances de la racine, du backend et du frontend |
| `npm run dev` | Lance backend et frontend en mode développement |
| `npm run build` | Construit le frontend pour la production |
| `npm start` | Démarre le backend et sert le frontend construit |
| `npm test` | Lance les tests du backend puis du frontend |
| `npm run test:backend` | Tests du backend (Jest et Supertest) |
| `npm run test:frontend` | Tests du frontend (Vitest et Testing Library) |
| `npm run docker:up` | Construit et lance les conteneurs Docker |
| `npm run docker:down` | Arrête les conteneurs |

## API REST

| Méthode | Adresse | Description |
|---|---|---|
| GET | `/api/health` | État de l'API |
| GET | `/api/products` | Liste des produits (filtres `category` et `search`) |
| GET | `/api/products/:id` | Détail d'un produit |
| GET | `/api/cart` | Consulter le panier |
| POST | `/api/cart/items` | Ajouter un article `{ productId, quantity }` |
| PUT | `/api/cart/items/:productId` | Modifier la quantité `{ quantity }` |
| DELETE | `/api/cart/items/:productId` | Supprimer un article |
| DELETE | `/api/cart` | Vider le panier |
| POST | `/api/orders/checkout` | Créer la commande `pending` et le paiement Stripe `{ customerEmail }` |
| GET | `/api/orders/:id` | Consulter une commande |
| POST | `/api/webhooks/stripe` | Webhook appelé par Stripe |

Les routes du panier et de la commande lisent l'en-tête **`x-session-id`** : le frontend génère un identifiant unique, le garde dans le navigateur et l'envoie à chaque requête. Chaque visiteur a ainsi son propre panier, sans compte.

## Paiement Stripe et webhook

1. Le client saisit son email : le frontend appelle `POST /api/orders/checkout`.
2. Le backend relit le panier, **recalcule le montant côté serveur** à partir des prix de la base, crée la commande `pending` puis un `PaymentIntent` Stripe, et renvoie le `clientSecret`.
3. Le client saisit sa carte dans le formulaire **Stripe Elements** : les données de carte ne passent jamais par le serveur.
4. Après le paiement, Stripe appelle `POST /api/webhooks/stripe`. Le backend vérifie la **signature**, contrôle que le montant encaissé correspond à la commande, puis passe la commande à `paid`.
5. La page de confirmation relit la commande jusqu'à ce qu'elle soit `paid`, puis vide le panier.

**Cartes de test Stripe** :

| Carte | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Carte refusée |

Date d'expiration : n'importe quelle date future. Code de sécurité : n'importe quels 3 chiffres.

## Tests

- **Backend** : 35 tests (Jest et Supertest). Les modèles MongoDB et le client Stripe sont remplacés par des doublures (mocks) : les tests ne touchent ni la base ni Stripe. Ils couvrent les produits, le panier, la commande, le webhook (signature invalide, paiement réussi, doublon, montant inattendu, paiement échoué) et les codes d'erreur.
- **Frontend** : 41 tests (Vitest et Testing Library, environnement jsdom). Ils couvrent le rendu conditionnel, les interactions (ajout au panier, quantités, recherche, filtre), la gestion des erreurs, le contexte du panier et les appels à l'API.

Vitest est utilisé à la place de Jest côté frontend : il s'écrit de la même façon (`describe`, `test`, `expect`, `vi.fn()` au lieu de `jest.fn()`), mais il comprend directement la configuration Vite et TypeScript du projet.

```bash
npm test
```

## Docker

Chaque application a son `Dockerfile`. Le frontend utilise un **build en deux étapes** : Node construit le site, puis Nginx sert uniquement les fichiers finis.

```bash
copy .env.example .env
npm run docker:up
```

Renseigner `VITE_STRIPE_PUBLISHABLE_KEY` dans le fichier `.env` de la racine avant de lancer. Les secrets du backend sont lus dans `backend/.env` et ne sont jamais copiés dans les images (`.dockerignore`).

- Frontend : http://localhost:3000
- Backend : http://localhost:5000

## CI/CD avec GitHub Actions

Le fichier `.github/workflows/ci.yml` s'exécute à chaque `push` et à chaque `pull request` sur `main` :

1. **Tests backend** : installation et lancement de Jest.
2. **Tests et build frontend** : installation, lancement de Vitest, puis construction du site.
3. **Images Docker** : construction des deux images (uniquement si les tests passent).
4. **Déploiement** : sur `main`, appelle le *deploy hook* de Render si le secret `RENDER_DEPLOY_HOOK_URL` est défini.

Render et Vercel redéploient aussi automatiquement à chaque `push` qui modifie respectivement `backend` ou `frontend`.

## Déploiement

### Base de données : MongoDB Atlas

Cluster gratuit, utilisateur de base dédié, accès réseau ouvert (`0.0.0.0/0`) car l'adresse IP de Render n'est pas fixe. La base est protégée par son nom d'utilisateur et son mot de passe.

### Backend : Render

- Service web, dossier racine `backend`, commande de build `npm install`, commande de démarrage `npm start`
- Variables : `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CLIENT_URL` (adresse du site Vercel, sans barre finale), `NODE_ENV=production`

### Frontend : Vercel

- Projet Vite, dossier racine `frontend`
- Variables : `VITE_API_URL` (adresse de l'API se terminant par `/api`) et `VITE_STRIPE_PUBLISHABLE_KEY`
- `frontend/vercel.json` renvoie toutes les adresses vers `index.html`, afin que le routage côté navigateur fonctionne (par exemple `/confirmation/:id` après un paiement)

### Webhook Stripe en production

Dans le tableau de bord Stripe (mode test), créer une destination de webhook vers `https://ecommerce-api-firas.onrender.com/api/webhooks/stripe` avec les événements `payment_intent.succeeded` et `payment_intent.payment_failed`, puis copier son secret de signature dans `STRIPE_WEBHOOK_SECRET` sur Render. Ce secret est différent de celui de la Stripe CLI utilisé en local.

## Choix techniques et sécurité

- **Panier persisté en base** (et non en session) : il survit au rechargement de la page et au redémarrage du serveur. Un index TTL supprime automatiquement les paniers abandonnés après 7 jours.
- **Montant calculé côté serveur** : le client n'envoie jamais le prix, il ne peut donc pas le falsifier. Les prix sont convertis en centimes pour Stripe.
- **Webhook sécurisé** : vérification de la signature (corps de requête brut), contrôle du montant encaissé, traitement idempotent (un événement reçu deux fois n'est appliqué qu'une fois).
- **Copie du nom et du prix dans la commande** : l'historique reste exact si le prix d'un produit change plus tard.
- **React Context** pour l'état du panier : un seul endroit de vérité, toujours synchronisé avec l'API.
- **Séparation `app.js` et `server.js`** : permet de tester l'API avec Supertest sans ouvrir de port.
- **Sécurité HTTP** : Helmet, CORS limité à l'adresse du frontend, validation des identifiants et des quantités, codes HTTP précis (400, 404, 502, 500).
- **Secrets** : jamais dans le code ni sur GitHub, uniquement dans les variables d'environnement. Les clés ont été renouvelées avant la mise en production.

## Limites et pistes d'amélioration

- Le stock n'est pas décrémenté après un paiement réussi (bonus du sujet non réalisé).
- Pas d'authentification utilisateur : le modèle `User` (mots de passe chiffrés avec bcrypt) est prêt, mais l'inscription et la connexion JWT ne sont pas implémentées.
- Pas de page de suivi des commandes pour un utilisateur connecté.