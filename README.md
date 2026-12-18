# Cantine scolaire OFY — Madaoua

Application de gestion de la cantine scolaire OFY Livraison (élèves, paiements, reçus, agents, bulletins, avis de rappel).

- Adresse : https://cantine-ofy.entrepriseofy.workers.dev
- `public/` : l'application (servie telle quelle).
- `worker/worker.js` : Worker Cloudflare (compte Entreprise OFY) qui sert `public/` depuis ce dépôt et fournit
  `/api/connexion`, `/api/sauvegardes`, `/verifier` et la sauvegarde automatique chaque nuit (KV `cantine-sauvegardes`).
- Les données sont dans Firebase Realtime Database ; l'adresse et la clé sont des variables secrètes du Worker.
- Nouvelle version : modifier `public/`, augmenter `public/version.json` et `APP_V` dans `public/index.html`, puis pousser sur `main`. Les téléphones se mettent à jour tout seuls.
