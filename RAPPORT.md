# Rapport de retour d'expérience

**Projet** : plateforme e-commerce fullstack (React, Node.js, MongoDB, Stripe)
**Auteur** : Mohamed Firas Laâdhari
**Dépôt** : https://github.com/mohamedfiraslaadhari/ecommerce-it
**Site en ligne** : https://ecommerce-it-firas.vercel.app

## 1. Ce que j'ai réalisé

J'ai conçu, développé, testé et déployé une application e-commerce dédiée à la vente de produits informatiques. Le backend Express expose une API REST connectée à MongoDB Atlas (produits, paniers, commandes, utilisateurs). Le frontend React avec TypeScript propose le catalogue, le panier, le paiement avec Stripe Elements et une page de confirmation. Les paiements sont validés par un webhook Stripe sécurisé.

J'ai aussi réalisé le bonus du sujet : le stock est décrémenté automatiquement après un paiement confirmé, une page « Mes commandes » permet de suivre les commandes, et une authentification par jeton JWT (inscription, connexion, déconnexion) rattache le panier et les commandes au compte de l'utilisateur. Chaque produit a une illustration.

Le projet comprend 115 tests automatisés (54 côté backend, 61 côté frontend), des Dockerfiles, un fichier Docker Compose et un pipeline GitHub Actions. L'application est déployée : API sur Render, frontend sur Vercel, données sur MongoDB Atlas. Un achat de test complet fonctionne sur le site en ligne, de l'ajout au panier jusqu'au passage de la commande à l'état « payée », avec la mise à jour du stock et l'affichage de la commande dans « Mes commandes ».

## 2. Difficultés rencontrées et solutions

- **Stripe non disponible en Tunisie.** Je n'ai pas pu choisir mon pays lors de la création du compte. Comme le projet n'utilise que le mode test, j'ai créé le compte avec un autre pays (France) : aucune activation ni information bancaire n'est nécessaire pour tester les paiements.
- **Secrets exposés pendant le travail.** Des clés et un mot de passe de base de données sont apparus dans des captures d'écran et des échanges. Avant la mise en ligne, j'ai changé le mot de passe MongoDB, créé une nouvelle clé Stripe et fait expirer l'ancienne. J'en ai retenu qu'un secret montré une seule fois doit être considéré comme compromis, et qu'il faut les garder uniquement dans les variables d'environnement. Pour la même raison, le secret des jetons JWT est différent en local et en production.
- **Vérification de la signature du webhook.** Stripe signe le corps brut de la requête : la route du webhook doit être déclarée avant `express.json()`, sinon la vérification échoue toujours. J'ai aussi ajouté un contrôle du montant encaissé et un traitement idempotent, car Stripe peut renvoyer un même événement. C'est aussi ce qui garantit que le stock n'est retiré qu'une seule fois.
- **Test local du webhook.** J'ai utilisé la Stripe CLI (`stripe listen`). Dans la version installée, il faut préciser les événements à transmettre avec `--events`. J'ai aussi confondu l'identifiant de la commande (MongoDB) avec celui du paiement Stripe (`pi_...`) lors d'un test : ce sont deux identifiants différents.
- **Déploiement du monorepo.** Vercel a détecté deux applications dans le dépôt. J'ai importé uniquement le dossier `frontend` comme projet, et ajouté un fichier `vercel.json` pour que les adresses comme `/confirmation/...` (utilisées par Stripe après le paiement) ne renvoient pas d'erreur 404.
- **Erreur CORS en production.** Le catalogue affichait « Impossible de joindre l'API » car la variable `CLIENT_URL` contenait une barre oblique finale, absente de l'origine envoyée par le navigateur. J'ai corrigé la variable, puis rendu le code tolérant en retirant automatiquement les barres finales. En ajoutant l'authentification, j'ai aussi dû autoriser l'en-tête `Authorization` dans la configuration CORS.
- **Pipeline GitHub Actions.** J'avais créé le dossier `.github` dans `backend` au lieu de la racine, ce qui empêchait GitHub de le lire. Je l'ai déplacé à la racine.
- **Choix de l'outil de test frontend.** Le sujet cite Jest, mais le projet utilise Vite : j'ai choisi Vitest, qui s'écrit de la même façon (`describe`, `expect`, `vi.fn()`) et s'intègre directement à la configuration existante.
- **Photos des produits.** Les photos des boutiques sont protégées par le droit d'auteur : j'ai donc créé 12 illustrations pour le projet. Le script de remplissage de la base détecte automatiquement une photo libre de droits si j'en ajoute une dans le dossier des images.
- **Rattachement des commandes à un compte.** Un visiteur peut acheter avant de créer un compte. Chaque commande garde donc l'identifiant de session du visiteur, et à l'inscription ou à la connexion, les commandes de cette session sont rattachées au compte.
- **Hébergement gratuit.** Render endort le service après une période d'inactivité (premier appel de 30 à 60 secondes). Je le réveille avant une démonstration.

## 3. Ce que j'ai appris

- Le cycle complet d'un paiement en ligne : intention de paiement, confirmation côté client, validation côté serveur par webhook.
- Calculer le montant côté serveur et ne jamais faire confiance aux données envoyées par le navigateur.
- L'authentification par jeton JWT : chiffrer les mots de passe, signer et vérifier un jeton, protéger certaines routes seulement, et rattacher une session anonyme à un compte.
- Écrire des tests avec des doublures (mocks) pour isoler le code de la base de données et de services externes comme Stripe.
- Organiser un monorepo et gérer les variables d'environnement entre le local, Docker et l'hébergement.
- Mettre en place une chaîne d'intégration et de déploiement continus.
- Diagnostiquer un problème en production en lisant les journaux (Render, Stripe, console du navigateur).

## 4. Méthode de travail et utilisation d'un assistant IA

J'ai travaillé module par module en suivant le découpage du sujet, en testant chaque étape avant de passer à la suivante et en sauvegardant sur GitHub après chaque module. J'ai été accompagné par un assistant IA (Claude) pour structurer le travail, produire et expliquer le code, créer les illustrations des produits et diagnostiquer les erreurs. J'ai moi-même créé et configuré les comptes et services (MongoDB Atlas, Stripe, Render, Vercel, GitHub), exécuté et vérifié chaque étape, et relu le code pour pouvoir l'expliquer lors de la soutenance.

## 5. Ce que je ferais ensuite

- Rattacher aussi le panier au compte, pour le retrouver sur tous les appareils (aujourd'hui, seules les commandes suivent le compte).
- Garder le jeton dans un cookie `HttpOnly` plutôt que dans le `localStorage`, et limiter le nombre de tentatives de connexion.
- Réserver le stock pendant le paiement, pour éviter que deux clients paient le dernier exemplaire en même temps.
- Remplacer les illustrations par des photos libres de droits.
- Ajouter des tests de bout en bout sur le parcours d'achat complet.