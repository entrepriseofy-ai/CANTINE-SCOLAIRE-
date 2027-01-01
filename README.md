# Cantine scolaire OFY — Madaoua

Application de gestion de la cantine scolaire OFY Livraison (élèves, paiements, reçus, agents, bulletins, avis de rappel).

- Adresse : https://cantine-ofy.entrepriseofy.workers.dev
- `public/` : l'application (servie telle quelle).
- `worker/worker.js` : Worker Cloudflare (compte Entreprise OFY) qui sert `public/` depuis ce dépôt et fournit
  `/api/connexion`, `/api/sauvegardes`, `/verifier` et la sauvegarde automatique chaque nuit (KV `cantine-sauvegardes`).
- Les données sont dans Firebase Realtime Database ; l'adresse et la clé sont des variables secrètes du Worker.
- Nouvelle version : modifier `public/`, augmenter `public/version.json` et `APP_V` dans `public/index.html`, puis pousser sur `main`. Les téléphones se mettent à jour tout seuls.

## WhatsApp automatique (prêt, pas encore relié)

L'appli (Bilan → « 🤖 WhatsApp automatique ») a deux options, grisées tant que le Worker n'a pas les secrets :
- **Rappel automatique** : chaque matin à 8 h (Niamey), l'avis part aux parents qui n'ont pas payé, `avd` jours (3 par défaut) après la date de paiement, une fois par mois. Le Worker revérifie chaque élève dans Firebase avant l'envoi : s'il a payé quelque chose depuis, rien ne part.
- **Reçu automatique** : dès qu'un paiement est enregistré, l'image du reçu part sur le WhatsApp du parent.
- Le bouton « Rappeler tous ceux qui n'ont pas payé » envoie alors tout d'un coup au lieu d'afficher les parents un par un.

Pour relier (WhatsApp Cloud API de Meta, payant au message) :
1. Compte Meta Business d'Entreprise OFY + application WhatsApp, numéro de la cantine relié (« coexistence » pour garder l'appli WhatsApp Business sur le téléphone, si Meta la propose pour le Niger), moyen de paiement dans Meta.
2. Deux modèles de message, catégorie « Utilité », langue `fr`, en-tête **image** :
   - `rappel_cantine` : « Bonjour chers parents de {{1}}. Petit rappel amical de la Cantine scolaire OFY Livraison (Madaoua) : le paiement de la cantine est attendu depuis le {{3}}. Montant à régler : {{2}}. Vous pouvez payer par MyNita, Amana ou Wave, ou appeler le 96 24 70 13. Si vous avez déjà payé, merci de nous répondre « payé » : nous vérifions tout de suite. Merci pour votre confiance ! »
   - `recu_cantine` : « Bonjour chers parents de {{1}}. Merci pour votre paiement de {{2}} à la Cantine scolaire OFY Livraison. Voici votre reçu N° {{3}}. Merci pour votre confiance ! »
   - `rentree_cantine` (facultatif, annonce ; Meta peut le classer « Marketing », ≈ 0,0225 $ par message) : « Bonjour chers parents de {{1}}. La Cantine scolaire OFY Livraison reprend le service le {{2}}. Récréation à 10 h et repas de midi à 12 h. Pour toute question, appelez le 96 24 70 13. Merci pour votre confiance ! »
   Sans vérification de l'entreprise par Meta, un numéro peut écrire à 250 personnes différentes par jour : assez pour la cantine.
3. Secrets du Worker `cantine-ofy` : `WA_TOKEN` (jeton permanent), `WA_PHONE_ID` (identifiant du numéro). Facultatif : `WA_LANG`, `WA_TPL_RAPPEL`, `WA_TPL_RECU`, `ORIGIN`.
4. Déployer `worker/worker.js` et ajouter le déclencheur cron `0 7 * * *` (en plus de celui de la sauvegarde de nuit).
