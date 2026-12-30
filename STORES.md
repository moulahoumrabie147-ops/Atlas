# Publier Atlas sur Google Play et l'App Store

Tout le code est prêt : applications Android (`android/`) et iPhone (`ios/`) faites avec Capacitor, icônes et écran de démarrage au logo Atlas, suppression de compte, page de confidentialité. Ce guide liste ce qu'il reste à faire, et que seul le propriétaire peut faire (comptes, paiements, signatures).

## 0. Avant tout

1. **Mettre le site en ligne** : fusionner la pull request, puis GitHub → Settings → Pages → branche `main`, dossier `/ (root)`. Adresse : `https://moulahoumrabie147-ops.github.io/Atlas/`.
2. **Remplir le contact du service client** dans `js/config.js` (`contact: { email: '...', phone: '...' }`). Les deux stores exigent un contact visible.
3. **Supabase → Authentication** :
   - URL Configuration : mettre l'adresse du site comme *Site URL* et l'ajouter aux *Redirect URLs*.
   - Sign In / Providers → Email : désactiver *Confirm email* (ou configurer un serveur SMTP).
4. **Créer son compte administrateur** sur `/admin/` avec l'e-mail du propriétaire.
5. **Identifiant de l'application** : `tn.atlas.marketplace`. On ne peut plus le changer après le premier envoi. Pour en choisir un autre, le remplacer dans `capacitor.config.json`, `android/app/build.gradle` (namespace et applicationId) et dans le projet Xcode.

Liens à donner aux stores :
- Politique de confidentialité : `https://moulahoumrabie147-ops.github.io/Atlas/confidentialite.html`
- Suppression du compte : même page, section 6 (dans l'application : Mon compte → Supprimer mon compte).
- Site / assistance : `https://moulahoumrabie147-ops.github.io/Atlas/#aide`

## 1. Google Play (Android)

**Compte** : [Google Play Console](https://play.google.com/console), 25 $ une seule fois, avec une carte internationale. Vérification d'identité de quelques jours.

**Clé de signature** (une seule fois, à garder précieusement : sans elle, plus de mise à jour possible) :

```bash
keytool -genkeypair -v -keystore atlas.keystore -alias atlas -keyalg RSA -keysize 2048 -validity 10000
```

Puis dans GitHub → Settings → Secrets and variables → Actions, ajouter :

| Secret | Valeur |
|---|---|
| `ATLAS_KEYSTORE_BASE64` | le fichier encodé : `base64 -w0 atlas.keystore` |
| `ATLAS_KEYSTORE_PASSWORD` | le mot de passe du fichier |
| `ATLAS_KEY_ALIAS` | `atlas` |
| `ATLAS_KEY_PASSWORD` | le mot de passe de la clé |

À chaque envoi sur GitHub, l'onglet **Actions → Android** construit :
- `atlas-android-test-apk` : à installer directement sur un téléphone Android pour tester (autoriser les « sources inconnues ») ;
- `atlas-google-play-aab` (si les secrets sont là) : le fichier à envoyer dans la Play Console.

**Dans la Play Console** : créer l'application « Atlas », langue par défaut français, puis :
- Fiche : titre, descriptions courte et longue (ci-dessous), icône `store/icon-1024.png` réduite en 512×512, bannière `store/feature-graphic-1024x500.png`, au moins 2 captures d'écran de téléphone.
- Contenu de l'application : politique de confidentialité, sécurité des données (nom, téléphone, adresse, e-mail collectés pour les commandes, non partagés à des fins publicitaires, suppression possible), classification du contenu, public cible (adultes).
- Les nouveaux comptes personnels doivent faire un **test fermé avec au moins 12 testeurs pendant 14 jours** avant la mise en production.

## 2. App Store (iPhone)

**Compte** : [Apple Developer Program](https://developer.apple.com/programs/), 99 $ par an. Pour une société, il faut un numéro D-U-N-S.

**Construire et envoyer** : il faut Xcode, donc un Mac, ou un service en ligne comme Codemagic ou Ionic Appflow.

Sur un Mac :

```bash
npm ci
```

```bash
npm run ios
```

Dans Xcode : choisir son équipe (Signing & Capabilities), puis Product → Archive → Distribute App → App Store Connect.

**Dans App Store Connect** : créer l'application avec l'identifiant `tn.atlas.marketplace`, puis remplir la fiche, les captures (iPhone 6,9 pouces), la politique de confidentialité, les « étiquettes de confidentialité » (mêmes données que pour Google) et un **compte de démonstration** pour les vérificateurs d'Apple (un compte client avec e-mail et mot de passe).

**Point d'attention** : Apple refuse les applications qui ne sont qu'un site web dans une coquille (règle 4.2). Atlas a des comptes, des commandes, un espace vendeur et des réglages propres au téléphone, ce qui aide. Si Apple refuse quand même, la parade habituelle est d'ajouter les notifications de commande (« Votre commande est expédiée »).

## 3. Textes pour les fiches

**Titre** : Atlas : marketplace tunisienne

**Description courte** (80 caractères) : Achetez en Tunisie : livraison dans les 24 gouvernorats, paiement à la livraison.

**Description longue** :

> Atlas, c'est la marketplace tunisienne. Électronique, maison, mode, beauté, sport, livres, et le meilleur du terroir et de l'artisanat tunisien : huile d'olive, dattes Deglet Nour, céramique de Nabeul, kilims…
>
> • Livraison dans les 24 gouvernorats, le lendemain dans le Grand Tunis
> • Paiement en espèces à la livraison
> • Livraison offerte dès 99 DT
> • Retour gratuit sous 7 jours
> • Application en français et en arabe
> • Suivi de vos commandes en temps réel
>
> Vous êtes commerçant, artisan ou producteur ? Ouvrez votre boutique sur Atlas et vendez partout en Tunisie.

**En arabe** :

> أطلس، السوق التونسية على الإنترنت. إلكترونيات، دار، ملابس، تجميل، رياضة، كتب، وأحسن منتوجات الجهات والصناعات التقليدية: زيت زيتون، دقلة نور، فخار نابل، مرقوم…
>
> • توصيل إلى الولايات الـ24، في الغد في تونس الكبرى
> • الدفع نقدا عند الاستلام
> • توصيل مجاني ابتداء من 99 دينارا
> • إرجاع مجاني خلال 7 أيام
> • التطبيق بالعربية والفرنسية

**Catégorie** : Shopping. **Mots-clés** : tunisie, achat, marketplace, livraison, paiement à la livraison, artisanat, terroir.

## 4. Mettre à jour les applications

Les applications contiennent une copie du site. Après une modification du site :

```bash
npm run sync
```

Puis envoyer sur GitHub : Actions reconstruit l'APK et l'AAB. Envoyer le nouvel AAB dans la Play Console, et une nouvelle archive Xcode pour l'iPhone (augmenter le numéro de version dans Xcode).
