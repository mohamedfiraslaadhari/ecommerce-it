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
|