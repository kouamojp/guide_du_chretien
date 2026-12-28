# Le Guide du Chrétien : application web et mobile

Première tranche de la [roadmap](../guide-du-chretien/docs/ROADMAP.md) : inscription, connexion et verset du jour, sur le web et Android, avec la même API.

## Démarrer

Node.js 24 LTS est recommandé. Avec Node 25, Metro (le serveur de l'app mobile) n'est pas pris en charge.

```bash
npm install
npm run dev        # API sur http://localhost:4000, web sur http://localhost:3000
npm run android    # dans un second terminal : ouvre l'app dans l'émulateur
npm run mobile     # ou : affiche un QR code à scanner avec Expo Go
```

Un téléphone doit être sur le même réseau Wi-Fi que l'ordinateur, et le pare-feu Windows doit autoriser Node.js (ports 4000 et 8081).

```bash
npm test           # tests de l'API
npm run typecheck  # vérification des types partout
npm run build      # version de production du web
```

## Organisation

| Dossier | Contenu |
|---|---|
| `apps/api` | API Express et base de données |
| `apps/web` | Site Next.js |
| `apps/mobile` | Application Expo (React Native) |
| `packages/shared` | Validation, types, client HTTP et couleurs communs |

## Base de données

Par défaut, l'API utilise PGlite, un PostgreSQL embarqué stocké dans `apps/api/.data`. Supprimer ce dossier remet la base à zéro.
Pour un vrai serveur PostgreSQL, copier `apps/api/.env.example` en `.env` et renseigner `DATABASE_URL`. C'est obligatoire en production.

La Bible Louis Segond 1910 (domaine public, source : eBible.org) est importée au premier démarrage.

## Administration

L'espace `/admin` du site permet de créer, relire, publier et programmer les contenus. Pour donner l'accès à un compte déjà inscrit :

```bash
npm run admin -- adresse@exemple.com             # ajouter --retirer pour annuler
```

Avec PGlite, arrêter l'API avant de lancer cette commande.

## Contenus à relire

Les commentaires fournis (7 pour la Foi dans `apps/api/src/content.ts`, 5 pour chacun des 11 autres thèmes dans `content-themes.ts`) sont des brouillons. Ils portent une mention « en attente de relecture », et l'API refuse de les servir en production tant que `reviewed` vaut `false` dans la table `daily_contents`.

Après le premier démarrage, une correction se fait dans l'administration : chaque brouillon du fichier n'est ajouté qu'une fois. Un nouveau brouillon s'ajoute à la fin de la liste, car sa position lui sert de numéro.

## Avant une mise en ligne

- Vérification de l'e-mail et mot de passe oublié
- Connexion avec Google et Apple
- Politique de confidentialité et export des données
- Limitation des tentatives partagée, si plusieurs instances de l'API tournent
- HTTPS, sauvegardes et adresse de l'API dans `EXPO_PUBLIC_API_URL`
