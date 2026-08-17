# Salawati

**ERP & boutique mobile pour librairie et papeterie.**
Une seule application pour vendre en magasin, vendre en ligne, piloter le stock, les clients, les
fournisseurs et l'administration.

Direction artistique **Primark** : bleu marine profond sur papier crème, typographie bold en
capitales, grandes images, étiquettes SALE rouges, beaucoup de respiration.

---

> 📄 Le périmètre, les règles métier et les critères de réussite sont décrits
> dans le **[cahier des charges produit (PRD)](docs/PRD.md)**.

> 🖥️ Le dépôt héberge aussi un **[site web premium](web/README.md)** (Next.js, Tailwind,
> React Three Fiber) dans le dossier `web/`. C'est un projet séparé, avec ses propres
> dépendances et sa propre direction artistique — palette Anthropic, fond encre et
> accent orange. Les deux applications ne partagent aucun code : travailler sur l'une
> ne peut pas casser l'autre.

## Sommaire

- [Démarrer](#démarrer)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Captures d'écran](#captures-décran)
- [Ce que fait l'application](#ce-que-fait-lapplication)
- [Architecture](#architecture)
- [Système de design](#système-de-design)
- [Données & mode hors ligne](#données--mode-hors-ligne)
- [Brancher un vrai backend](#brancher-un-vrai-backend)
- [Qualité & performances](#qualité--performances)
- [Limites connues](#limites-connues)

---

## Démarrer

```bash
npm install
npm start          # Expo — QR code pour iOS / Android
npm run ios        # simulateur iOS (macOS)
npm run android    # émulateur Android
npm run web        # navigateur
```

**Prérequis** : Node 20+, Expo SDK 57, React Native 0.86, React 19.

Vérifications :

```bash
npm run typecheck  # TypeScript strict, zéro erreur
npm run lint
```

### Build web + captures

```bash
npm run export:web       # génère dist/
npm run serve:web        # sert dist/ sur http://localhost:8080
npm run screenshots      # 20 écrans, thème clair
npm run screenshots:dark
npm run screenshots:tablet
```

---

## Comptes de démonstration

Mot de passe unique : **`salawati`**

| Rôle | E-mail | Accès |
|------|--------|-------|
| Administrateur | `admin@salawati.ma` | Tout, y compris réglages, magasins et exports |
| Gérant | `gerant@salawati.ma` | Stock, achats, dépenses, rapports |
| Caissier | `caisse@salawati.ma` | Caisse, stock (lecture), commandes |
| Employé | `employe@salawati.ma` | Réception stock, préparation |
| Client | `client@salawati.ma` | Boutique, commandes, fidélité |

L'écran de connexion propose aussi un accès direct en un tap pour chaque rôle.

---

## Captures d'écran

Toutes les captures du dossier `screenshots/` sont générées **depuis l'application réelle**
(React Native for Web dans un viewport iPhone 15 Pro), pas maquettées.

| Boutique | | |
|---|---|---|
| ![Accueil](screenshots/01-accueil.png) | ![Catégories](screenshots/02-categories.png) | ![Recherche](screenshots/03-recherche.png) |
| Accueil · hero, rayons, rails | Catégories · deux volets | Recherche · filtres & tri |
| ![Produit](screenshots/04-produit.png) | ![Panier](screenshots/05-panier.png) | ![Favoris](screenshots/06-favoris.png) |
| Fiche produit · parallaxe, avis | Panier · retrait, coupons | Favoris · souhaits, comparateur |
| ![Compte](screenshots/07-compte.png) | ![Connexion](screenshots/08-connexion.png) | ![Fidélité](screenshots/18-fidelite.png) |
| Mon compte · fidélité, hors ligne | Connexion · rôles de démo | Fidélité · niveaux & coupons |

| Back-office | | |
|---|---|---|
| ![Tableau de bord](screenshots/09-dashboard.png) | ![Produits](screenshots/10-admin-produits.png) | ![Stock](screenshots/11-admin-stock.png) |
| Tableau de bord temps réel | Catalogue · marges, seuils | Stock · alertes, mouvements |
| ![Commandes](screenshots/12-admin-commandes.png) | ![Caisse](screenshots/13-admin-caisse.png) | ![Rapports](screenshots/14-admin-rapports.png) |
| Pipeline de commandes | Caisse (POS) · rendu monnaie | Rapports · PDF / Excel |

| Autres | | |
|---|---|---|
| ![Gestion](screenshots/15-admin-gestion.png) | ![Scanner](screenshots/16-scanner.png) | ![Notifications](screenshots/17-notifications.png) |
| Index back-office par rôle | Scanner ISBN / EAN | Centre de notifications |
| ![Commandes client](screenshots/19-commande.png) | ![Chat](screenshots/20-chat.png) | ![Dark mode](screenshots/01-accueil-dark.png) |
| Commandes, factures, retours | Support en direct | Dark mode |

Chaque écran existe aussi en `-dark` et `-tablet` dans `screenshots/`.

---

## Ce que fait l'application

### Boutique (client)

- **Accueil** — header premium qui se réduit au scroll, hero slider automatique, rayons,
  produits populaires, nouveautés, promotions, meilleures ventes, marques, recommandations,
  vus récemment.
- **Catégories** — navigation à deux volets : rayons à gauche, sous-catégories à droite.
- **Recherche** — recherche intelligente sans diacritiques, suggestions, historique,
  filtres (stock, promo, rayon, marque, note, langue), 6 tris, recherche vocale, scan ISBN.
- **Fiche produit** — cover en parallaxe, prix barré et remise, disponibilité et emplacement
  rayon, options de livraison, description, caractéristiques, avis avec histogramme,
  produits similaires.
- **Panier** — barre de progression « livraison offerte », 3 modes de retrait, steppers,
  coupons, récapitulatif TVA.
- **Commande** — tunnel en 3 étapes (livraison / paiement / récapitulatif), 4 moyens de
  paiement, confirmation animée avec points fidélité.
- **Favoris / souhaits / comparateur** — trois listes distinctes, comparateur matriciel
  jusqu'à 4 produits avec mise en évidence du meilleur.
- **Compte** — profil, fidélité, commandes, factures, retours, réservations, thème,
  bascule hors ligne.
- **Fidélité** — 4 niveaux, récompenses échangeables, coupons.
- **Notifications**, **chat support**, **scanner**.

### Back-office (personnel)

- **Tableau de bord** — CA jour/semaine/mois/année, bénéfice, panier moyen, commandes en
  attente, ruptures, nouveaux clients, courbe de CA interactive, répartition par rayon,
  top ventes, activité récente en temps réel.
- **Produits** — table opérationnelle (SKU, marge, seuil, emplacement), filtres
  stock faible / rupture / promo / archivés, éditeur complet en bottom sheet.
- **Stock** — alertes de réapprovisionnement, journal des mouvements (entrée, sortie, vente,
  retour, ajustement, transfert, perte), sessions d'inventaire, saisie guidée avec aperçu
  du stock résultant.
- **Commandes** — pipeline avec transition d'état en un tap, filtres par statut, détail.
- **Caisse (POS)** — grille tactile, ticket, 4 moyens de paiement, calcul du rendu monnaie,
  impression thermique, écriture des mouvements de stock.
- **Rapports** — quotidien / hebdomadaire / mensuel / annuel, compte de résultat, courbes
  CA et marge, mix rayons, moyens de paiement, canaux, dépenses, export PDF / Excel /
  ticket Z / sauvegarde cloud.
- **Clients**, **fournisseurs**, **commandes fournisseurs** (avec suggestions de réassort
  calculées depuis le rayon), **dépenses**, **employés & permissions**, **magasins**
  (multi-boutique), **livraisons**, **réglages**.

---

## Architecture

```
app/                        Routes expo-router (file-based)
  _layout.tsx               Providers, polices, thème, Stack racine
  (auth)/                   Connexion, inscription
  (shop)/                   6 onglets client
  (admin)/                  5 onglets back-office
  admin/                    Écrans back-office poussés (POS, rapports, clients…)
  product/[id].tsx          Fiche produit
  category/[slug].tsx       Rayon
  orders/                   Commandes client + détail
  checkout.tsx  scanner.tsx  chat.tsx  compare.tsx  loyalty.tsx  notifications.tsx

src/
  domain/                   Modèle métier + matrice de permissions
  data/                     Catalogue, jeu de données, requêtes catalogue
  store/                    Zustand : auth, catalogue, panier, commandes,
                            notifications, données utilisateur, file de synchro
  theme/                    Tokens, thèmes clair/sombre, responsive
  components/
    ui/                     Primitives (Text, Button, Input, Sheet, Toast…)
    charts/                 AreaChart, BarChart, DonutChart, Sparkline
    product/                Cover générée, carte, ligne, rail
    home/                   Hero carousel, tuiles de rayon
    layout/                 Header collapsible, tab bar animée, Screen
  utils/                    Formatage, recherche, aléatoire déterministe

tools/                      Serveur statique + harnais de captures
```

### Principes

1. **Le domaine ne connaît pas les écrans.** `src/domain/models.ts` décrit le métier ;
   les composants n'inventent jamais leur propre notion de « en stock » ou de « remise ».
2. **Une seule porte d'entrée par lecture.** Toute lecture du catalogue passe par
   `queryProducts` — recherche, rayon, rails et table admin partagent le même tri.
3. **Toute écriture passe par la file de synchronisation.** `useSyncStore.enqueue` rend
   l'interface optimiste par construction et le mode hors ligne gratuit.
4. **Les permissions sont des données.** `src/domain/permissions.ts` est la seule source :
   le garde d'accès et la matrice affichée aux gérants lisent la même table.
5. **Aucune couleur ni marge en dur.** Tout vient de `src/theme/tokens.ts`.

---

## Système de design

| | |
|---|---|
| **Palette** | Marine `#10307E` (structure, CTA), rouge SALE `#E8112D` (uniquement les prix cassés), neutres chauds « papier » |
| **Typographie** | Inter 400 → 800, échelle calée sur les HIG iOS, tracking négatif sur les grandes tailles, capitales pour les libellés |
| **Espacement** | Grille de 4 pt, jetons `xxs` → `7xl` |
| **Rayons** | 6 → 38 px + `pill` |
| **Élévation** | 5 niveaux volontairement très légers : le liseré fin sépare, l'ombre ne fait que suggérer |
| **Motion** | 90 → 520 ms, 3 ressorts (`press`, `soft`, `bouncy`), respect de « Réduire les animations » |
| **Responsive** | 4 breakpoints, gouttière et nombre de colonnes dérivés, contenu borné à 1080 px sur tablette |

### Animations

Fade, slide, scale, parallaxe, micro-interactions, ripple Android, rebond du cœur favori et
du badge panier, skeleton loaders animés sur le thread UI, pull-to-refresh, transitions
douces entre onglets. Toutes les animations tournent via Reanimated **sur le thread UI**,
donc à 60 fps même quand le thread JS travaille.

### Accessibilité

Rôles et libellés sur tous les éléments interactifs, cibles ≥ 44 pt, contrastes validés
en clair **et** en sombre, `allowFontScaling` plafonné à 1,4, respect de *Reduce Motion*.

### Graphiques

La palette catégorielle a été validée par un contrôle automatique (bande de clarté, plancher
de chroma, séparation daltonisme, plancher vision normale, contraste sur le fond) pour les
deux thèmes. L'identité n'est jamais portée par la couleur seule : chaque graphique fournit
une légende **et** des étiquettes directes. Voir `src/components/charts/palette.ts`.

---

## Données & mode hors ligne

Le jeu de données est **déterministe** : `src/utils/random.ts` fournit un générateur seedé,
donc prix, stocks, notes et courbes sont identiques sur tous les appareils et à chaque
lancement. Aucun appel réseau n'est nécessaire pour afficher le catalogue.

- **52 produits** (livres marocains, arabes et classiques + papeterie), 10 rayons,
  11 éditeurs / marques, 20 clients, 6 employés, 3 magasins, 48 commandes, 60 mouvements de
  stock, 4 promotions, 5 fournisseurs.
- **Couvertures générées** : aucune image distante. Chaque produit rend une couverture
  vectorielle déterministe (dégradé + motif + typographie). Zéro octet téléchargé, zéro
  image cassée, fonctionne hors ligne, net à toutes les tailles.
- **Persistance** : chaque store Zustand est persisté dans AsyncStorage. Un démarrage à
  froid sans réseau retrouve le panier, les favoris, l'historique et les écritures en
  attente.
- **File d'attente hors ligne** : toute mutation est empilée dans `syncStore` puis rejouée
  au retour du réseau. La bascule hors ligne est testable depuis *Compte → Mode hors ligne*
  ou *Réglages → Connexion*.

---

## Brancher un vrai backend

Le code est écrit pour que la bascule tienne en trois points :

1. **`src/store/syncStore.ts` → `flush()`** — remplacer le `setTimeout` par le client HTTP.
   Le contrat est « la promesse résolue = mutation acquittée ».
2. **`src/store/catalogStore.ts` → `refresh()`** — remplacer le délai par le `GET` du
   catalogue. La stratégie de fusion (`merge`) conserve déjà les éditions locales.
3. **`src/store/authStore.ts` → `signIn()`** — remplacer la comparaison locale par l'appel
   d'authentification ; le reste de l'application ne lit que `user.role`.

Aucun composant ne fait d'appel réseau : les écrans ne parlent qu'aux stores.

---

## Qualité & performances

- **TypeScript strict**, aucune erreur (`npm run typecheck`).
- **Listes virtualisées** partout (`FlatList` avec `windowSize`, `removeClippedSubviews`,
  `initialNumToRender` calibrés).
- **Recherche différée** (`useDeferredValue`) : la frappe reste fluide pendant que la liste
  se recalcule.
- **Animations sur le thread UI** (Reanimated 4 + worklets).
- **Zéro image distante** : rien à charger, rien à mettre en cache, rien à casser.
- **Sélecteurs Zustand fins** : un ajout au panier ne re-rend pas la grille entière.

---

## Limites connues

Ce dépôt est une application complète mais autonome — elle embarque son jeu de données au
lieu d'un serveur. Concrètement :

- **Pas de backend.** Les paiements, la synchronisation cloud, l'envoi d'e-mails et
  l'impression thermique affichent le parcours complet côté application et signalent
  l'action, mais aucun service externe n'est appelé.
- **Recherche vocale** : l'entrée UI existe, la reconnaissance nécessite un module natif
  (`expo-speech-recognition`) et une demande de permission.
- **Scanner** : fonctionne réellement sur iOS/Android via `expo-camera`. Sur le build web
  (celui utilisé pour les captures), la caméra n'est pas disponible : l'écran bascule sur la
  saisie manuelle et un bouton « Démo ».
- **Notifications push** : le centre de notifications est local ; l'envoi distant demande
  `expo-notifications` et des identifiants APNs / FCM.

---

## Licence

Projet privé — Librairie Salawati, Casablanca.
