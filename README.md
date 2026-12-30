# Atlas : la marketplace tunisienne

Marketplace multi-vendeurs pour la Tunisie, comme Amazon, en français et en arabe. Trois applications partagent la même base de données :

| Application | Adresse | Pour qui |
|---|---|---|
| Boutique | `/` | Les clients : catalogue, recherche, panier, commande, suivi |
| Atlas Vendeur | `/vendeur/` | Les vendeurs : boutique, produits avec photos, commandes, statistiques |
| Atlas Admin | `/admin/` | Le propriétaire : validation des vendeurs, commandes, produits, utilisateurs |

## Fonctionnalités

**Boutique (clients)**
- Français et arabe (de droite à gauche), bouton de changement de langue, mode sombre automatique
- 9 catégories, recherche sans accents (aussi en arabe), tri, filtres de prix et de promotions
- Fiche produit : délai de livraison selon le gouvernorat, stock, vendeur
- Panier : livraison 7 DT, offerte dès 99 DT ; prix en dinars à 3 décimales
- Commande avec paiement à la livraison ; prix, stock et frais vérifiés par le serveur
- Compte client facultatif (historique, nom prérempli) ; suivi d'une commande sans compte avec la référence et le téléphone

**Atlas Vendeur**
- Inscription, demande d'ouverture de boutique, attente de validation
- Tableau de bord : chiffre d'affaires, commandes à traiter, meilleures ventes, stock bas
- Produits : ajout et modification en français et en arabe, photo (3 Mo max), prix barré, stock, mise en ligne ou retrait
- Commandes : uniquement les articles de sa boutique, adresse du client, changement de statut (en préparation, expédiée, livrée, annulée)

**Atlas Admin**
- Vue d'ensemble : ventes, commandes du jour, ventes des 14 derniers jours, par statut, par gouvernorat, meilleures boutiques
- Vendeurs : validation et suspension des boutiques
- Commandes : recherche, filtre par statut, changement de statut
- Produits : retrait et suppression ; utilisateurs : changement de rôle

**Applications téléphone**
- Android et iPhone (dossiers `android/` et `ios/`, faits avec [Capacitor](https://capacitorjs.com)), au logo du drapeau tunisien
- Le site s'installe aussi directement depuis le navigateur (« Ajouter à l'écran d'accueil ») et s'ouvre sans réseau
- Suppression du compte dans l'application, page [Confidentialité et conditions](confidentialite.html) en français et en arabe
- Guide pas à pas pour Google Play et l'App Store : [STORES.md](STORES.md) (comptes, signature, fiches, textes, captures dans `store/`)

## Architecture

- Site statique (HTML, CSS, JavaScript sans build), donc hébergeable gratuitement sur GitHub Pages.
- Base de données, comptes et photos : [Supabase](https://supabase.com) (projet `atlas`). Le schéma complet est dans `supabase/schema.sql` et les données de démonstration dans `supabase/seed.sql`.
- La sécurité repose sur les règles d'accès de la base (RLS) : un client ne voit que ses commandes, un vendeur que ses produits et les articles qui le concernent, et seul l'administrateur valide les boutiques. La clé dans `js/config.js` est une clé publique prévue pour être dans le navigateur.
- Si le serveur est injoignable, la boutique bascule sur le catalogue de démonstration (`js/data.js`) et l'indique par un bandeau.

## Construire les applications

```bash
npm ci
```

```bash
npm run sync
```

`npm run sync` copie le site dans `www/` puis dans les projets Android et iPhone. GitHub Actions construit l'APK Android de test à chaque envoi (onglet Actions → Android) et vérifie que l'application iPhone se compile.

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000, http://localhost:8000/vendeur/ et http://localhost:8000/admin/.

## Mise en ligne

0. Remplir le contact du service client dans `js/config.js`.
1. Fusionner la branche dans `main`, puis Settings → Pages → branche `main`, dossier `/ (root)`.
2. Dans Supabase → Authentication → URL Configuration, mettre l'adresse du site (par exemple `https://<compte>.github.io/Atlas/`) comme Site URL et dans les Redirect URLs.
3. Dans Supabase → Authentication → Sign In / Providers → Email : désactiver « Confirm email » pour que les comptes marchent tout de suite, ou configurer un serveur d'e-mails (SMTP) pour envoyer les confirmations.
4. Créer son compte administrateur sur `/admin/` avec l'adresse e-mail du propriétaire : elle reçoit automatiquement le rôle administrateur.
5. Quand de vrais vendeurs arrivent, retirer les 6 boutiques de démonstration (colonne `is_demo`) depuis Supabase.

## Pistes pour la suite

- Paiement en ligne (carte bancaire, e-dinar) avec un prestataire tunisien
- Société de livraison avec suivi des colis, notifications SMS ou WhatsApp
- Avis clients vérifiés après livraison
