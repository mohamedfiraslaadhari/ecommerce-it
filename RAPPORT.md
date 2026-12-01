# Rapport de retour d'expérience

**Projet** : plateforme e-commerce fullstack (React, Node.js, MongoDB, Stripe)
**Auteur** : Mohamed Firas Laâdhari
**Dépôt** : https://github.com/mohamedfiraslaadhari/ecommerce-it
**Site en ligne** : https://ecommerce-it-firas.vercel.app

## 1. Ce que j'ai réalisé

J'ai conçu, développé, testé et déployé une application e-commerce dédiée à la vente de produits informatiques. Le backend Express expose une API REST connectée à MongoDB Atlas (produits, paniers, commandes, utilisateurs). Le frontend React avec TypeScript propose le catalogue, le panier, le paiement avec Stripe Elements et une page de confirmation. Les paiements sont validés par un webhook Stripe sécurisé.

Le projet comprend 76 tests automatisés (35 côté backend, 41 côté frontend), des Dockerfiles, un fichier Docker Compose et un pipeline GitHub Actions. L'application est déployée : API sur Render, frontend sur Vercel, données sur MongoDB Atlas. Un achat de test complet fonctionne sur le site en ligne, de l'ajout au panier jusqu'au passage de la commande à l'état « payée ».

## 2. Difficultés rencontrées et solutions

- **Stripe non disponible en Tunisie.** Je n'ai pas pu choisir mon pays lors de la création du compte. Comme le projet n'utilise que le mode test, j'ai créé le compte avec un autre pays (France) : aucune activation ni information bancaire n'est nécessaire pour tester les paiements.
- **Secrets exposés pendant le travail.** Des clés et un mot de passe de base de données sont apparus dans des captures d'écran et des échanges. Avant la mise en ligne, j'ai changé le mot de passe MongoDB, créé une nouvelle clé Stripe et fait expirer l'ancienne. J'en ai retenu qu'un secret montré une seule fois doit être considéré comme compromis, et qu'il faut les garder uniquement dans les variables d'environnement.
- **Vérification de la signature du webhook.** Stripe signe le corps brut de la requête : la route du webhook doit être déclarée avant `express.json()`, sinon la vérification échoue toujours. J'ai aussi ajouté un contrôle du montant encaissé et un traitement idempotent, car Stripe peut renvoyer un même événement.
- **Test local du webhook.** J'ai utilisé la Stripe CLI (`stripe listen`). Dans la version installée, il faut préciser les événements à transmettre avec `--events`. J'ai aussi confondu l'identifiant de la commande (MongoDB) avec celui du paiement Stripe (`pi_...`) lors d'un test : ce sont deux identifiants différents.
- **Déploiement du monorepo.** Vercel a détecté deux applications dans le dépôt. J'ai importé uniquement le dossier `frontend` comme projet, et ajouté un fichier `vercel.json` pour que les adresses comme `/confirmation/...` (utilisées par Stripe après le paiement) ne renvoient pas d'erreur 404.
- **Erreur CORS en production.** Le catalogue affichait « Impossible de joindre l'API » car la variable `CLIENT_URL` contenait une barre oblique finale, absente de l'origine envoyée par le navigateur. J'ai corrigé la variable, puis rendu le code tolérant en retirant automatiquement les barres finales.
- **Pipeline GitHub Actions.** J'avais créé le dossier `.github` dans `backend` au lieu de la racine, ce qui empêchait GitHub de le lire. Je l'ai déplacé à la racine.
- **Choix de l'outil de test frontend.** Le sujet cite Jest, mais le projet utilise Vite : j'ai choisi Vitest, qui s'écrit de la même façon (`describe`, `expect`, `vi.fn()`) et s'intègre directement à la configuration existante.
- **Hébergement gratuit.** Render endort le service après une période d'inactivité (premier appel de 30 à 60 secondes). Je le réveille avant une démonstration.

## 3. Ce que j'ai appris

- Le cycle complet d'un paiement en ligne : intention de paiement, confirmation côté client, validation côté serveur par webhook.
- Calculer le montant côté serveur et ne jamais faire confiance aux données envoyées par le navigateur.
- Écrire des tests avec des doublures (mocks) pour isoler le code de la base de données et de services externes comme Stripe.
- Organiser un monorepo et gérer les variables d'environnement entre le local, Docker et l'hébergement.
- Mettre en place une chaîne d'intégration et de déploiement continus.
- Diagnostiquer un problème en production en lisant les journaux (Render, Stripe, console du navigateur).

## 4. Méthode de travail et utilisation d'un assistant IA

J'ai travaillé module par module en suivant le découpage du sujet, en testant chaque étape avant de passer à la suivante et en sauvegardant sur GitHub après chaque module. J'ai été accompagné par un assistant IA (Claude) pour structurer le travail, produire et expliquer le code, et diagnostiquer les erreurs. J'ai moi-même créé et configuré les comptes et services (MongoDB Atlas, Stripe, Render, Vercel, GitHub), exécuté et vérifié chaque étape, et relu le code pour pouvoir l'expliquer lors de la soutenance.

## 5. Ce que je ferais ensuite

- Décrémenter le stock après un paiement réussi.
- Ajouter l'authentification JWT, pour lier le panier et les commandes à un compte (le modèle `User` est déjà prêt).
- Ajouter une page de suivi des commandes.
- Ajouter des tests de bout en bout sur le parcours d'achat.