# Atlas : la marketplace tunisienne

Boutique en ligne multi-vendeurs pour la Tunisie, comme Amazon : catalogue par catégories, recherche, fiche produit, panier, commande avec paiement à la livraison et livraison dans les 24 gouvernorats.

## Fonctionnalités (v0.1, démonstration)

- Accueil : promotions, meilleures ventes, « Fait en Tunisie »
- 9 catégories, recherche (sans accents), tri, filtre de prix et filtre des promotions
- Fiche produit : délai de livraison selon le gouvernorat, stock, vendeur
- Panier : quantités, livraison 7 DT, offerte dès 99 DT
- Commande : vérification du téléphone tunisien, paiement à la livraison
- Historique « Mes commandes » et formulaire « Vendre sur Atlas »
- Prix en dinars (3 décimales), interface en français, mode sombre automatique

Le panier et les commandes sont gardés dans le navigateur (localStorage). Les produits, les vendeurs et les avis sont des exemples (`js/data.js`).

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Mettre en ligne

Site statique sans étape de build : GitHub Pages (Settings → Pages → branche `main`, dossier `/`), Vercel ou Netlify.

## Prochaines étapes pour un vrai lancement

1. Backend et base de données (produits, commandes, comptes clients et vendeurs)
2. Espace vendeur : ajout de produits avec photos, gestion du stock
3. Paiement en ligne (carte bancaire, e-dinar) avec un prestataire de paiement tunisien
4. Intégration d'une société de livraison et suivi des colis
5. Version arabe (RTL) et notifications SMS
