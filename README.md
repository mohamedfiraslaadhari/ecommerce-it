# E-commerce Informatique

Plateforme e-commerce fullstack dédiée à la vente de produits informatiques : catalogue, panier, paiement sécurisé avec Stripe, comptes utilisateurs et suivi des commandes.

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
10. [Authentification et suivi des commandes (bonus)](#authentification-et-suivi-des-commandes-bonus)
11. [Tests](#tests)
12. [Docker](#docker)
13. [CI/CD avec GitHub Actions](#cicd-avec-github-actions)
14. [Déploiement](#déploiement)
15. [Choix techniques et sécurité](#choix-techniques-et-sécurité)
16. [Limites et pistes d'amélioration](#limites-et-pistes-damélioration)
17. [Développement étape par étape (détail du code)](#développement-étape-par-étape-détail-du-code)

## Fonctionnalités

- Catalogue de 12 produits informatiques illustrés, avec recherche par nom et filtre par catégorie
- Panier persistant (enregistré en base) : ajout, modification des quantités, suppression, vidage
- Contrôle du stock à chaque ajout et à chaque changement de quantité
- Tunnel de paiement avec Stripe Elements (carte bancaire en mode test)
- Commande créée en statut `pending`, passée à `paid` par le webhook Stripe
- Page de confirmation qui attend la validation du webhook, puis vide le panier
- **Bonus** : stock décrémenté automatiquement après un paiement confirmé
- **Bonus** : page « Mes commandes » (suivi des commandes avec leur statut)
- **Bonus** : comptes utilisateurs avec authentification JWT (inscription, connexion, déconnexion) et commandes rattachées au compte
- Tests automatisés (backend et frontend), conteneurs Docker et pipeline CI/CD

## Technologies

| Partie | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Axios, React Context, Stripe Elements |
| Backend | Node.js, Express, Mongoose, Helmet, CORS, Morgan, dotenv, bcryptjs, jsonwebtoken |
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
    B->>M: Commande passée à paid et stock décrémenté
    F->>B: GET /api/orders/:id
    B-->>F: status = paid
```

Le backend suit une organisation en couches : **modèle** (forme des données), **contrôleur** (logique métier), **route** (adresse de l'API), avec un **middleware** qui vérifie le jeton JWT des utilisateurs connectés.

## Structure du projet

```
ecommerce-it/
├── .github/workflows/ci.yml     Pipeline GitHub Actions
├── backend/
│   ├── src/
│   │   ├── config/              Connexion MongoDB et client Stripe
│   │   ├── controllers/         Produits, panier, commandes, webhook, authentification
│   │   ├── middleware/          Vérification du jeton JWT
│   │   ├── models/              Product, Cart, Order, User (Mongoose)
│   │   ├── routes/              Routes Express
│   │   ├── app.js               Application Express (sans démarrage)
│   │   ├── server.js            Démarrage du serveur
│   │   └── seed.js              Remplissage de la base (12 produits)
│   ├── tests/                   Tests Jest et Supertest
│   └── Dockerfile
├── frontend/
│   ├── public/products/         Images des produits (illustrations SVG)
│   ├── src/
│   │   ├── components/          Header, ProductCard, PaymentForm
│   │   ├── context/             CartContext/CartProvider, AuthContext/AuthProvider
│   │   ├── hooks/               useCart, useAuth
│   │   ├── pages/               Catalogue, Panier, Paiement, Confirmation, Mes commandes, Connexion, Inscription
│   │   ├── services/            Client Axios, session, jeton, appels à l'API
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

4. Générer le secret des jetons JWT et le copier dans `JWT_SECRET` (fichier `backend/.env`) :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

5. Remplir la base avec les produits d'exemple :

```bash
node backend/src/seed.js
```

6. Lancer le backend et le frontend ensemble :

```bash
npm run dev
```

- Frontend : http://localhost:5173
- Backend : http://localhost:5000

7. Dans un second terminal, lancer l'écoute du webhook Stripe, puis copier le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET` (fichier `backend/.env`) :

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
| `JWT_SECRET` | Secret qui signe les jetons d'authentification |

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
| GET | `/api/orders` | Commandes du compte connecté, ou du visiteur (identifiant de session) |
| GET | `/api/orders/:id` | Consulter une commande |
| POST | `/api/auth/register` | Créer un compte `{ name, email, password }` : renvoie un jeton JWT |
| POST | `/api/auth/login` | Se connecter `{ email, password }` : renvoie un jeton JWT |
| GET | `/api/auth/me` | Utilisateur correspondant au jeton (jeton obligatoire) |
| POST | `/api/webhooks/stripe` | Webhook appelé par Stripe |

Les routes du panier et des commandes lisent l'en-tête **`x-session-id`** : le frontend génère un identifiant unique, le garde dans le navigateur et l'envoie à chaque requête. Chaque visiteur a ainsi son propre panier, sans compte. Un utilisateur connecté envoie en plus l'en-tête **`Authorization: Bearer <jeton>`**.

## Paiement Stripe et webhook

1. Le client saisit son email : le frontend appelle `POST /api/orders/checkout`.
2. Le backend relit le panier, **recalcule le montant côté serveur** à partir des prix de la base, crée la commande `pending` puis un `PaymentIntent` Stripe, et renvoie le `clientSecret`.
3. Le client saisit sa carte dans le formulaire **Stripe Elements** : les données de carte ne passent jamais par le serveur.
4. Après le paiement, Stripe appelle `POST /api/webhooks/stripe`. Le backend vérifie la **signature**, contrôle que le montant encaissé correspond à la commande, passe la commande à `paid` puis **retire du stock** les quantités vendues (le stock ne descend jamais sous 0).
5. La page de confirmation relit la commande jusqu'à ce qu'elle soit `paid`, puis vide le panier.

**Cartes de test Stripe** :

| Carte | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Carte refusée |

Date d'expiration : n'importe quelle date future. Code de sécurité : n'importe quels 3 chiffres.

## Authentification et suivi des commandes (bonus)

### Comptes utilisateurs avec JWT

- **Inscription** (`/register`) : nom, email, mot de passe de 8 caractères minimum. L'email doit être unique. Le mot de passe est chiffré avec bcrypt par le modèle `User` et n'est jamais renvoyé.
- **Connexion** (`/login`) : le serveur renvoie un **jeton JWT** signé, valable 7 jours. Un même message (« Email ou mot de passe incorrect ») est renvoyé pour un email inconnu et pour un mot de passe faux, afin de ne pas révéler si un email existe.
- **Côté frontend** : le jeton est gardé dans le navigateur et ajouté à chaque requête (`Authorization: Bearer ...`) par un intercepteur Axios. L'état de connexion est géré avec React Context (`AuthProvider`, hook `useAuth`). Au démarrage, le site vérifie le jeton avec `/api/auth/me` et efface la session si le serveur répond 401.
- **Middleware** : `optionalAuth` identifie l'utilisateur sans bloquer la requête (routes des commandes, qui marchent aussi sans compte), `requireAuth` refuse avec 401 (route `/api/auth/me`).

### Suivi des commandes

- La page **Mes commandes** (`/orders`) affiche chaque commande avec sa date, ses articles, son total et son statut (payée, en attente de paiement, paiement échoué).
- Chaque commande est liée à l'identifiant de session du visiteur et, s'il est connecté, à son compte.
- **Rattachement** : à l'inscription ou à la connexion, les commandes et le panier du visiteur sont rattachés à son compte. Une commande passée avant la création du compte n'est donc pas perdue, et les commandes du compte sont visibles depuis n'importe quel navigateur.
- Les commandes « en attente » ne restent visibles que 30 minutes, pour ne pas encombrer la liste de paiements abandonnés.

### Stock

Le stock est décrémenté par le webhook Stripe, après l'encaissement : seul le webhook prouve que l'argent est arrivé. La mise à jour est faite par la base (`stock = max(0, stock - quantité)`) et n'est appliquée qu'une fois, même si Stripe renvoie l'événement.

### Images des produits

Les 12 produits ont une illustration SVG créée pour le projet, dans `frontend/public/products`. Le script `backend/src/seed.js` utilise automatiquement une photo (`.jpg`, `.png` ou `.webp`) du même nom si elle existe dans ce dossier.

## Tests

- **Backend** : 54 tests (Jest et Supertest). Les modèles MongoDB et le client Stripe sont remplacés par des doublures (mocks) : les tests ne touchent ni la base ni Stripe. Ils couvrent les produits, le panier, la commande, le webhook (signature invalide, paiement réussi, stock décrémenté, doublon, montant inattendu, paiement échoué), l'authentification (inscription, connexion, jeton, commandes du compte) et les codes d'erreur.
- **Frontend** : 61 tests (Vitest et Testing Library, environnement jsdom). Ils couvrent le rendu conditionnel, les interactions (ajout au panier, quantités, recherche, filtre, connexion, inscription, déconnexion), la gestion des erreurs, les contextes du panier et de l'authentification, et les appels à l'API.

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

Renseigner `VITE_STRIPE_PUBLISHABLE_KEY` dans le fichier `.env` de la racine avant de lancer. Les secrets du backend (dont `JWT_SECRET`) sont lus dans `backend/.env` et ne sont jamais copiés dans les images (`.dockerignore`).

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
- Variables : `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET`, `CLIENT_URL` (adresse du site Vercel, sans barre finale), `NODE_ENV=production`

### Frontend : Vercel

- Projet Vite, dossier racine `frontend`
- Variables : `VITE_API_URL` (adresse de l'API se terminant par `/api`) et `VITE_STRIPE_PUBLISHABLE_KEY`
- `frontend/vercel.json` renvoie toutes les adresses vers `index.html`, afin que le routage côté navigateur fonctionne (par exemple `/confirmation/:id` après un paiement)

### Webhook Stripe en production

Dans le tableau de bord Stripe (mode test), créer une destination de webhook vers `https://ecommerce-api-firas.onrender.com/api/webhooks/stripe` avec les événements `payment_intent.succeeded` et `payment_intent.payment_failed`, puis copier son secret de signature dans `STRIPE_WEBHOOK_SECRET` sur Render. Ce secret est différent de celui de la Stripe CLI utilisé en local. De même, `JWT_SECRET` a une valeur différente en local et en production.

## Choix techniques et sécurité

- **Panier persisté en base** (et non en session) : il survit au rechargement de la page et au redémarrage du serveur. Un index TTL supprime automatiquement les paniers abandonnés après 7 jours.
- **Montant calculé côté serveur** : le client n'envoie jamais le prix, il ne peut donc pas le falsifier. Les prix sont convertis en centimes pour Stripe.
- **Webhook sécurisé** : vérification de la signature (corps de requête brut), contrôle du montant encaissé, traitement idempotent (un événement reçu deux fois n'est appliqué qu'une fois).
- **Stock décrémenté après l'encaissement** : un client qui ferme son onglet ou dont le paiement échoue ne fait pas baisser le stock à tort.
- **Authentification** : mots de passe chiffrés avec bcrypt, jetons JWT signés et limités à 7 jours, même message d'erreur pour un email inconnu et un mot de passe faux.
- **Copie du nom et du prix dans la commande** : l'historique reste exact si le prix d'un produit change plus tard.
- **React Context** pour l'état du panier et de l'authentification : un seul endroit de vérité, toujours synchronisé avec l'API.
- **Séparation `app.js` et `server.js`** : permet de tester l'API avec Supertest sans ouvrir de port.
- **Sécurité HTTP** : Helmet, CORS limité à l'adresse du frontend, validation des identifiants et des quantités, codes HTTP précis (400, 401, 404, 409, 502, 500).
- **Secrets** : jamais dans le code ni sur GitHub, uniquement dans les variables d'environnement. Les clés ont été renouvelées avant la mise en production.

## Limites et pistes d'amélioration

- Le panier reste lié au navigateur (identifiant de session) : seules les commandes suivent le compte sur tous les appareils.
- Le jeton JWT est gardé dans le `localStorage` : un cookie `HttpOnly` serait plus sûr contre le vol par un script malveillant. Il n'y a ni jeton de rafraîchissement, ni limitation du nombre de tentatives de connexion.
- Le stock est retiré après le paiement, sans réservation pendant le paiement : deux clients peuvent payer le dernier exemplaire en même temps.
- Pas de tests de bout en bout (Playwright ou Cypress) sur le parcours d'achat complet.
- Les images sont des illustrations : elles peuvent être remplacées par des photos libres de droits.
- Le service gratuit de Render s'endort après une période d'inactivité.

## Développement étape par étape (détail du code)

Cette section explique comment le projet a été construit, module par module, en suivant le découpage du sujet : les commandes lancées, les fichiers créés, le code important et la raison des choix. Pour chaque module, une vérification permet de confirmer que l'étape fonctionne avant de passer à la suivante.

| Module | Contenu |
|---|---|
| [1](#module-1--initialisation-du-projet) | Monorepo, Git, scripts npm, backend Express et frontend React qui communiquent |
| [2](#module-2--modélisation-des-données) | MongoDB Atlas, quatre modèles Mongoose, script de remplissage |
| [3](#module-3--api-produits-et-panier) | Routes REST, contrôleurs, panier persisté en base |
| [4](#module-4--intégration-stripe) | PaymentIntent, commande en attente, webhook signé |
| [5](#module-5--tests-backend) | Jest, Supertest, mocks |
| [6](#module-6--initialisation-du-frontend) | Client Axios, session, types, routage |
| [7](#module-7--composants-principaux) | État du panier, catalogue, panier, paiement, confirmation |
| [8](#module-8--tests-frontend) | Vitest, Testing Library |
| [9](#module-9--automatisation-docker-et-cicd) | Scripts, Docker, GitHub Actions |
| [10](#module-10--déploiement) | Atlas, Render, Vercel, webhook de production |
| [11](#module-11--bonus) | Stock, suivi des commandes, authentification JWT, images |

### Module 1 : initialisation du projet

**Objectif** : un monorepo avec un backend Express et un frontend React qui se parlent, lançables d'une seule commande.

**Commandes** (dans le dossier du projet) :

```bash
git init
git branch -M main
npm init -y
npm install -D concurrently

mkdir backend
cd backend
npm init -y
npm install express mongoose dotenv cors helmet morgan stripe
npm install -D nodemon jest supertest
cd ..

npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install axios react-router-dom
```

**Scripts du `package.json` racine** : `concurrently` lance les deux applications en même temps.

```json
"scripts": {
  "install:all": "npm install && npm install --prefix backend && npm install --prefix frontend",
  "dev": "concurrently -n BACK,FRONT -c blue,green \"npm run dev --prefix backend\" \"npm run dev --prefix frontend\"",
  "build": "npm run build --prefix frontend",
  "test": "npm run test:backend && npm run test:frontend"
}
```

**Scripts du backend** (`backend/package.json`) : `"start": "node src/server.js"`, `"dev": "nodemon src/server.js"`, `"test": "jest --runInBand"`.

**Code clé** :

- `backend/src/app.js` construit l'application Express (Helmet, CORS limité à l'adresse du frontend, Morgan, `express.json()`, route `/api/health`, réponse 404 pour les routes inconnues).
- `backend/src/server.js` charge `dotenv`, se connecte à la base (Module 2) puis écoute le port. **Séparer `app.js` et `server.js`** permet de tester l'API avec Supertest sans ouvrir de port.
- `.gitignore` exclut `node_modules`, `.env`, `dist`, `coverage` : les secrets ne partent jamais sur GitHub. Chaque `.env` a un `.env.example` sans valeur secrète, qui est versionné.

**Vérification** : `npm run dev`, puis `http://localhost:5000/api/health` renvoie `{"status":"ok", ...}` et `http://localhost:5173` affiche le site.

### Module 2 : modélisation des données

**MongoDB Atlas** : cluster gratuit, utilisateur de base dédié, accès réseau `0.0.0.0/0` (l'adresse IP de Render n'est pas fixe), chaîne de connexion placée dans `MONGODB_URI` (fichier `backend/.env`).

**Connexion** (`backend/src/config/db.js`) : le serveur s'arrête avec un message clair si la connexion échoue.

```js
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connecté : ${conn.connection.host}`);
  } catch (error) {
    console.error(`Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
};
```

**Les quatre modèles** (`backend/src/models/`), chacun avec `{ timestamps: true }` :

- `Product` : nom, description, prix (`min: 0`), catégorie (`enum` de 8 valeurs), stock (entier, `min: 0`), image. Chaque contrainte a un message d'erreur en français.
- `Cart` : `sessionId` unique, liste d'articles (référence vers un produit et quantité de 1 à 99), `expiresAt`. Un **index TTL** supprime le panier expiré :

```js
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

- `Order` : articles (copie du nom, du prix et de la quantité), `totalAmount`, `stripePaymentIntentId` (indexé), `status` parmi `pending`, `paid`, `failed`, `cancelled`.
- `User` : email unique, mot de passe chiffré avant l'enregistrement et exclu des requêtes par défaut :

```js
password: { type: String, required: true, minlength: 8, select: false },

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};
```

**Choix** : le panier *référence* les produits (prix et stock toujours à jour) ; la commande *copie* le nom et le prix (l'historique reste exact si un prix change).

**Remplissage** : `node backend/src/seed.js` vide la collection puis insère 12 produits avec `insertMany`, qui passe par la validation des modèles.

**Vérification** : dans Atlas, **Data Explorer**, base `ecommerce`, collection `products` : 12 documents.

### Module 3 : API produits et panier

**Organisation** : une route (`routes/`) appelle une fonction de contrôleur (`controllers/`), branchée dans `app.js` avec `app.use("/api/products", productRoutes)` et `app.use("/api/cart", cartRoutes)`.

**Produits** (`productController.js`) :

- `getProducts` : filtre facultatif par catégorie et recherche par nom. Le texte cherché est « échappé » pour qu'un visiteur ne puisse pas injecter une expression régulière.

```js
const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
filter.name = { $regex: escaped, $options: "i" };
const products = await Product.find(filter).sort({ createdAt: -1 });
```

- `getProductById` : identifiant mal formé (`mongoose.Types.ObjectId.isValid`) donne 400, produit absent donne 404.

**Panier** (`cartController.js`) : le visiteur est reconnu par l'en-tête `x-session-id`.

- `addItem` valide l'identifiant et la quantité, vérifie que le produit existe, **additionne** la quantité si l'article est déjà dans le panier, refuse de dépasser le stock (400) ou 99 par article, prolonge l'expiration, enregistre, puis renvoie le panier avec **statut 201**.
- `formatCart` calcule les sous-totaux et le total **côté serveur** à partir des prix de la base.
- `updateItem`, `removeItem` et `clearCart` complètent les cinq routes : consulter, ajouter, modifier, supprimer, vider.

**Vérification** avec `curl` (adresses et corps JSON dans la section « API REST ») : ajout, consultation, modification, suppression, dépassement du stock (400) et en-tête manquant (400).

### Module 4 : intégration Stripe

**Compte** : Stripe en **mode test**, clé secrète dans `STRIPE_SECRET_KEY` (`backend/src/config/stripe.js` crée le client).

**Création de la commande** (`orderController.js`, fonction `createCheckout`) :

1. lit le panier et refuse s'il est vide ou si le stock est insuffisant ;
2. **recalcule le total** depuis les prix de la base ;
3. crée la commande `pending` ;
4. crée le `PaymentIntent` (montant en **centimes**), avec l'identifiant de la commande en métadonnée :

```js
const paymentIntent = await stripe.paymentIntents.create({
  amount: versCentimes(totalAmount),
  currency: "eur",
  automatic_payment_methods: { enabled: true },
  metadata: { orderId: order._id.toString() },
});
order.stripePaymentIntentId = paymentIntent.id;
await order.save();
```

5. renvoie `{ orderId, clientSecret, totalAmount, currency }` (201). Si Stripe échoue, la commande passe à `failed` et l'API répond 502.

**Webhook** (`webhookController.js`). La route est déclarée **avant** `express.json()` : Stripe signe le texte exact reçu.

```js
app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), handleStripeWebhook);
app.use(express.json());
```

La fonction `handleStripeWebhook` :

1. vérifie la signature avec `stripe.webhooks.constructEvent(req.body, signature, STRIPE_WEBHOOK_SECRET)` (400 si invalide) ;
2. sur `payment_intent.succeeded` : retrouve la commande, **ignore** l'événement si elle est déjà `paid` (idempotence), **contrôle** que `amount_received` correspond au total, passe la commande à `paid` ;
3. sur `payment_intent.payment_failed` : passe la commande à `failed` ;
4. répond `{ received: true }`.

**Test en local avec la Stripe CLI** :

```bash
stripe login
stripe listen --events payment_intent.succeeded,payment_intent.payment_failed --forward-to localhost:5000/api/webhooks/stripe
```

Le secret `whsec_...` affiché est copié dans `STRIPE_WEBHOOK_SECRET`. Un paiement de test se confirme avec `stripe payment_intents confirm <pi_...> --payment-method=pm_card_visa --return-url=http://localhost:5173` : la commande passe de `pending` à `paid`.

### Module 5 : tests backend

**Principe** : les modèles MongoDB et le client Stripe sont remplacés par des doublures (mocks). Les tests vérifient la logique du code, sans base ni réseau. `NODE_ENV=test` (défini par Jest) coupe le journal Morgan.

```js
jest.mock("../src/models/Product", () => ({ find: jest.fn(), findById: jest.fn() }));
const app = require("../src/app");

test("répond 404 si le produit n'existe pas", async () => {
  Product.findById.mockResolvedValue(null);
  const res = await request(app).get(`/api/products/${PRODUCT_ID}`);
  expect(res.status).toBe(404);
});
```

**Fichiers** (`backend/tests/`) : `health`, `products`, `cart`, `orders`, `webhook`, `auth`. Chaque `beforeEach` appelle `jest.resetAllMocks()` pour isoler les tests. **Exécution** : `npm run test:backend` (54 tests).

### Module 6 : initialisation du frontend

- **Variables** (`frontend/.env`) : `VITE_API_URL` et `VITE_STRIPE_PUBLISHABLE_KEY`, lues avec `import.meta.env`.
- **Client Axios unique** (`services/api.ts`) : un intercepteur ajoute à chaque requête l'identifiant de session et, si l'utilisateur est connecté, son jeton.

```js
api.interceptors.request.use((config) => {
  config.headers.set("x-session-id", getSessionId());
  const token = getToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});
```

- **Session** (`services/session.ts`) : un identifiant unique (`crypto.randomUUID()`) est créé une fois et gardé dans le `localStorage`.
- **Types** (`types/index.ts`) : `Product`, `Cart`, `Order`, `User`... décrivent la forme exacte des données de l'API.
- **Appels à l'API** (`services/shopApi.ts`) : une fonction par route (`fetchProducts`, `addToCart`, `createCheckout`, `fetchMyOrders`, `loginUser`...).
- **Routage** : `main.tsx` enveloppe l'application dans `BrowserRouter`, `AuthProvider` et `CartProvider` ; `App.tsx` déclare les routes (`/`, `/cart`, `/checkout`, `/orders`, `/login`, `/register`, `/confirmation/:orderId`).

### Module 7 : composants principaux

- **Panier avec React Context** : `CartProvider` garde le panier, et tous les composants le lisent avec `useCart()`. Une fonction `run` exécute une action et met l'état à jour avec la réponse de l'API.

```js
const run = useCallback(async (action) => {
  try { setCart(await action()); setError(""); return true; }
  catch (e) { setError(getErrorMessage(e)); return false; }
}, []);
```

- **Catalogue** (`ProductsPage`) : recherche avec une attente de 300 ms pendant la frappe, filtre par catégorie, message vert à l'ajout. `ProductCard` ne connaît pas l'API : il reçoit un produit et une fonction `onAdd`.
- **Panier** (`CartPage`) : boutons + et - (désactivés à 1 et au stock maximum), suppression, vidage, total.
- **Paiement** (`CheckoutPage`) : l'utilisateur saisit son email, `createCheckout` renvoie le `clientSecret`, puis `Elements` affiche `PaymentForm`. Les données de carte restent chez Stripe.

```js
const result = await stripe.confirmPayment({
  elements,
  confirmParams: { return_url: `${window.location.origin}/confirmation/${orderId}` },
});
```

- **Confirmation** (`ConfirmationPage`) : relit la commande toutes les 2 secondes (10 essais au maximum) jusqu'à `paid`, puis vide le panier. Elle ne se fie jamais à la seule redirection du navigateur.

### Module 8 : tests frontend

**Outil** : Vitest (compatible Jest), avec Testing Library dans un faux navigateur (jsdom).

```ts
export default mergeConfig(viteConfig, defineConfig({
  test: { environment: "jsdom", setupFiles: "./src/test/setup.ts", css: false },
}));
```

`src/test/setup.ts` nettoie l'écran après chaque test, et `src/test/factories.ts` fabrique de fausses données (`makeProduct`, `makeCart`, `makeUser`, `makeAuthValue`). Les tests vérifient ce que voit l'utilisateur : rendu conditionnel, clics, messages d'erreur, contextes et appels à l'API.

```tsx
test("désactive le bouton en rupture de stock", () => {
  render(<ProductCard product={makeProduct({ stock: 0 })} onAdd={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Ajouter au panier" })).toBeDisabled();
});
```

**Exécution** : `npm run test:frontend` (61 tests dans 13 fichiers de `src/__tests__`).

### Module 9 : automatisation, Docker et CI/CD

- **Backend** (`backend/Dockerfile`) : image Node 22 légère, `npm ci --omit=dev`, démarrage de `src/server.js`.
- **Frontend** (`frontend/Dockerfile`) : build en **deux étapes**. Node construit le site (les variables `VITE_*` sont fournies en arguments de build), puis Nginx sert uniquement le dossier `dist`. `nginx.conf` renvoie toutes les adresses vers `index.html` (routage côté navigateur).
- **`docker-compose.yml`** : deux services, frontend sur le port 3000 et backend sur le port 5000, avec `env_file: ./backend/.env`. Les `.dockerignore` empêchent de copier `.env` dans les images.
- **Pipeline** (`.github/workflows/ci.yml`), à chaque `push` et `pull request` sur `main` : `backend-tests` (installation puis Jest), `frontend-tests` (installation, Vitest, build), `docker-build` (images, avec `needs` sur les deux premières tâches), puis `deploy` (uniquement sur `main` ; appelle le *deploy hook* de Render si le secret `RENDER_DEPLOY_HOOK_URL` existe).

**Vérification** : onglet **Actions** de GitHub, quatre tâches vertes.

### Module 10 : déploiement

**Backend sur Render** (service web gratuit, région Francfort) :

| Réglage | Valeur |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |

Variables d'environnement : `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET`, `CLIENT_URL` (adresse du frontend, **sans barre oblique finale**) et `NODE_ENV=production`. `PORT` est fourni par Render.

**Frontend sur Vercel** : projet Vite, Root Directory `frontend`, variables `VITE_API_URL` (adresse de l'API se terminant par `/api`) et `VITE_STRIPE_PUBLISHABLE_KEY`. Le fichier `frontend/vercel.json` renvoie toutes les adresses vers `index.html`, pour que `/confirmation/...` (utilisée par Stripe après le paiement) ne renvoie pas d'erreur 404 :

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

**Webhook de production** : dans Stripe (mode test), destination vers `https://ecommerce-api-firas.onrender.com/api/webhooks/stripe` avec les deux événements, puis son secret `whsec_...` dans `STRIPE_WEBHOOK_SECRET` sur Render (différent de celui de la Stripe CLI).

**Piège rencontré** : `CLIENT_URL` finissant par `/` faisait refuser les requêtes par CORS. Le code retire maintenant les barres finales :

```js
const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
```

**Vérification** : `/api/health` sur l'API en ligne, catalogue sur le site, achat de test complet avec la carte `4242 4242 4242 4242`, événement du webhook en statut 200 dans Stripe.

### Module 11 : bonus

#### Stock décrémenté après paiement

Dans le webhook, une fois la commande marquée `paid`, la mise à jour est faite **par la base** : le stock ne devient jamais négatif. Une erreur sur le stock n'annule pas un paiement déjà enregistré.

```js
await Product.updateOne({ _id: item.product }, [
  { $set: { stock: { $max: [0, { $subtract: ["$stock", item.quantity] }] } } },
]);
```

Comme l'idempotence ignore une commande déjà `paid`, le stock n'est retiré qu'une fois.

#### Suivi des commandes

- Le modèle `Order` reçoit `sessionId` (indexé), rempli à la création de la commande.
- `GET /api/orders` (`getMyOrders`) renvoie les commandes du compte connecté ou, sinon, celles du visiteur. Les commandes `pending` ne restent visibles que 30 minutes.
- La page `OrdersPage` (`/orders`) affiche date, articles, total et statut (badge payée, en attente, échouée).

#### Authentification JWT

**Backend** :

- `authController.js` : `register` valide le nom, l'email et le mot de passe (8 à 72 caractères), refuse un email déjà utilisé (409), crée le compte (mot de passe chiffré par le modèle) et renvoie un jeton. `login` charge le mot de passe avec `.select("+password")`, le compare avec `comparePassword`, et renvoie **le même message** (401) pour un email inconnu et un mot de passe faux. `getMe` renvoie l'utilisateur du jeton.

```js
const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
```

- `middleware/auth.js` : `optionalAuth` identifie l'utilisateur sans jamais bloquer (utilisé sur les commandes) ; `requireAuth` répond 401 sans jeton valide (utilisé sur `/api/auth/me`).
- **Rattachement** : à l'inscription et à la connexion, `linkSession` rattache au compte les commandes et le panier du visiteur (`Order.updateMany({ sessionId, user: null }, { user })`), donc une commande passée avant la création du compte n'est pas perdue.
- `app.js` autorise l'en-tête `Authorization` dans la configuration CORS.

**Frontend** :

- `services/authStorage.ts` garde le jeton et l'utilisateur dans le navigateur ; l'intercepteur Axios envoie le jeton à chaque requête.
- `AuthProvider` restaure la session au démarrage, vérifie le jeton avec `/api/auth/me` et **efface la session si le serveur répond 401**.
- Pages `LoginPage` et `RegisterPage` (confirmation du mot de passe, messages d'erreur de l'API). `Header` affiche Connexion et Inscription, ou le nom de l'utilisateur et Déconnexion. Au paiement, l'email est pré-rempli si l'utilisateur est connecté.

#### Images des produits

Les 12 illustrations SVG sont dans `frontend/public/products` (servies par le frontend). `seed.js` cherche pour chaque produit un fichier du même nom, avec une photo (`.jpg`, `.png`, `.webp`) prioritaire sur le `.svg`.

**Vérification** : inscription, « Mes commandes » (commande d'avant l'inscription conservée), connexion dans une fenêtre privée (mêmes commandes), mauvais mot de passe refusé, stock qui baisse après un achat.

### Commandes de vérification

| Commande | Résultat attendu |
|---|---|
| `npm run test:backend` | 54 tests réussis |
| `npm run test:frontend` | 61 tests réussis |
| `npm run build` | Build du frontend sans erreur |
| `git ls-files \| findstr /i "\.env"` | Seulement des fichiers `.env.example` |