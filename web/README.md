# Salawati — site web premium

Boutique en ligne de la librairie-papeterie Salawati. Next.js, Tailwind, React Three Fiber.

> Ce dossier est **indépendant** de l'application mobile Expo qui vit à la racine du dépôt.
> Les deux projets ne partagent aucune dépendance : on peut travailler sur l'un sans
> jamais casser l'autre.

---

## Démarrer

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

Vérifications :

```bash
npm run typecheck  # TypeScript strict
npm run build      # build de production
```

---

## Ce qui est fait

Première étape volontairement limitée, pour valider la direction artistique avant
d'aller plus loin :

- **Header** en glassmorphism (fixe, plus opaque au défilement), méga-menu, recherche
  avec autocomplétion, panier avec badge animé et mini-aperçu, tiroir mobile
- **Hero 3D** — livre ouvert, stylo et carnet en React Three Fiber, parallaxe à la souris,
  titre qui apparaît mot par mot, bouton avec lueur au survol
- **Footer** — bloc lettre d'information, badges de confiance, colonnes de liens

Puis la page d'accueil complète, en cinq temps :

1. **Rayons** — cinq cartes, la première sur deux colonnes ; les sous-rayons se
   déplient au survol
2. **Sélection** — huit articles, cartes à inclinaison 3D et reflet qui suit le
   pointeur, ajout au panier depuis la grille
3. **Manifeste** — la respiration de la page : une phrase en grand, révélée ligne
   par ligne, sur un halo en parallaxe
4. **Rentrée** — un seul bandeau promotionnel, daté
5. **Avis** — trois clients, trois histoires précises

Pas encore fait : catalogue, fiche produit, panier, commande, espace client, admin,
Firebase, paiement.

---

## Arborescence

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx        Polices, métadonnées SEO, données structurées, header + footer
│   │   ├── page.tsx          Page d'accueil (pour l'instant : le hero seul)
│   │   └── globals.css       Jetons de design + utilitaires (verre, grain, lueurs)
│   ├── components/
│   │   ├── layout/           Header, MegaMenu, SearchBar, CartButton, Footer, Newsletter
│   │   ├── hero/             Hero (texte + mise en page) et HeroScene (la 3D)
│   │   ├── home/             Categories, Featured, Manifesto, Promo, Reviews
│   │   └── ui/               Logo, Button, Reveal, TiltCard, ProductCover, SectionHeading
│   ├── hooks/                usePrefersReducedMotion, useParallax
│   ├── lib/                  catalog.ts (données), format.ts (prix)
│   └── store/                cart.ts (Zustand + localStorage)
├── tools/
│   ├── screenshot.mjs        Harnais de captures d'écran
│   ├── build-artifact.mjs    Fabrique la page autonome en un fichier
│   └── artifact/             Remplaçants de next/link et next/dynamic
└── screenshots/              PNG générés
```

---

## Le système de couleurs — palette « Reliure »

Les matières d'un atelier de reliure : encre d'imprimerie, papier ivoire, toile de
couverture, kraft, chemise manille. Le nom des jetons dit la matière, pas la marque
dont ils sont issus.

| Rôle | Jeton | Hex |
|------|-------|-----|
| Fond de page | `ink-900` | `#100F0D` |
| Surface | `ink-850` | `#151412` |
| Surface haute | `ink-700` | `#282621` |
| Bordure | `ink-600` | `#302D27` |
| **Accent — toile de reliure** | `cloth-500` | `#D97757` |
| Accent profond | `cloth-600` | `#CC785C` |
| Kraft | `kraft` | `#D4A27F` |
| Manille | `manilla` | `#EBDBBC` |
| Texte | `ivory-100` | `#F0EEE6` |
| Texte secondaire | `ivory-300` | `#B0AEA6` |

**Deux couleurs de service**, qui ne servent qu'à dire quelque chose de précis :

| Rôle | Jeton | Hex |
|------|-------|-----|
| Disponibilité | `sage-400` | `#93B183` |
| Promotion, prix barré | `garnet-500` / `garnet-400` | `#B83F38` / `#E0645C` |

Sans elles, une étiquette « −17 % » crierait dans la couleur des boutons d'achat, et
le regard ne saurait plus quoi suivre. Les gris de la rampe `ink` portent tous une
pointe de chaud : un gris neutre paraît bleu à côté d'une page imprimée.

Tout est déclaré dans le bloc `@theme` de `src/app/globals.css`. Changer une valeur
là-bas se répercute partout — **aucun composant n'écrit un hexadécimal en dur.**

Typographie : **Fraunces** pour les titres, **Inter** pour le texte. Chargées par
`next/font`, donc servies depuis notre domaine (pas de requête vers Google, pas de
saut de mise en page).

---

## Captures d'écran

```bash
npm run build
npm run screenshots        # lance le serveur, capture, écrit dans screenshots/
```

Le script pilote un vrai Chromium avec WebGL activé en rendu logiciel
(SwiftShader) : ce qui est capturé est bien la scène 3D telle qu'un navigateur
la dessine, pas une maquette.

Si un serveur tourne déjà : `BASE_URL=http://localhost:3000 npm run screenshots`.

---

## Faire relire la maquette par un lien

```bash
npm run artifact           # écrit artifact/salawati.html — un seul fichier, ~1,3 Mo
```

La page contient la feuille de style, le JavaScript et la scène 3D. Aucune requête
réseau hors les polices Google. On peut l'envoyer par message et l'ouvrir depuis un
téléphone, sans rien installer.

Ce n'est **pas une copie du site** : `tools/build-artifact.mjs` importe `Header`,
`Hero` et `Footer` depuis `src/` et les compile avec esbuild. Le design ne peut donc
pas dériver. Deux modules de Next sont remplacés par des versions minimales dans
`tools/artifact/` — une page sans serveur n'a ni routeur (`next/link` devient une
balise `<a>`) ni découpage de paquet (`next/dynamic` monte le composant directement).

Pour un vrai hébergement statique plus tard :

```bash
npm run export             # 65 pages prérendues dans out/
```

---

## Choix techniques

**Pourquoi de la géométrie plutôt qu'un modèle 3D importé ?** Un fichier `.glb` de
livre pèse facilement plusieurs mégaoctets et doit être téléchargé avant d'apparaître.
Ici les trois objets sont construits avec des boîtes et des cylindres : la scène tient
en quelques kilo-octets et se recolore depuis la palette.

**Pourquoi la 3D est-elle chargée à part ?** `three.js` pèse lourd et n'a aucun sens
côté serveur, qui n'a pas de carte graphique. `next/dynamic` avec `ssr: false` la sort
du bundle initial : le texte du hero est dans le HTML de départ, la 3D arrive après.
Si WebGL est indisponible, on garde une lueur à la place — jamais un carré vide.

**Pourquoi un paquet unique pour la page autonome ?** Première tentative : recoller
l'export statique de Next en un fichier. Elle échoue, et c'est instructif — Next
découpe le JavaScript en morceaux qu'il va chercher **par leur adresse**, au moment
où il en a besoin. Le morceau qui contient Three.js n'est même pas mentionné dans le
HTML. Sans serveur pour les servir, rien ne se charge. D'où le paquet esbuild, sans
découpage.

**Accessibilité.** Le méga-menu s'ouvre au clavier comme au survol, la recherche suit
le motif ARIA « combobox » (flèches, Entrée, Échap), et tout mouvement s'arrête quand
le système réclame `prefers-reduced-motion`.

---

## Prochaines étapes

1. Rangées de la page d'accueil : catégories, produits populaires, avis, promotion
2. Catalogue avec filtres et cartes à effet de tilt 3D
3. Fiche produit (galerie, zoom, variantes, avis)
4. Panier et commande
5. Firebase (authentification, base de données, images) puis paiement
