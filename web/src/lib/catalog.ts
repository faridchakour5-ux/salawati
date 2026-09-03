import type { Money } from './format';

/**
 * Catalogue du site.
 *
 * Les catégories et les marques reprennent celles de l'application mobile
 * (`src/data/catalog.ts` à la racine du dépôt) pour que les deux vitrines
 * parlent du même fonds. Le regroupement de premier niveau suit en revanche
 * la navigation du site — cinq entrées de méga-menu plutôt que l'arbre
 * complet, parce qu'un menu qui déroule quarante liens n'aide personne.
 *
 * C'est volontairement des données locales : le design se valide sans
 * dépendre d'un backend. Le branchement Firebase remplacera ce fichier par
 * des requêtes, sans toucher aux composants qui consomment ces types.
 */

export interface Category {
  slug: string;
  name: string;
  /** Une ligne qui dit ce qu'on trouve dans le rayon. Affichée dans le méga-menu. */
  tagline: string;
  children: SubCategory[];
}

export interface SubCategory {
  slug: string;
  name: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  /** Auteur pour un livre, fabricant pour une fourniture. */
  brand: string;
  categorySlug: string;
  price: Money;
  /** Prix barré, si l'article est en promotion. */
  compareAtPrice?: Money;
  rating: number;
  reviewCount: number;
  inStock: boolean;
}

/* ------------------------------------------------------------------ */
/* Catégories                                                          */
/* ------------------------------------------------------------------ */

export const CATEGORIES: Category[] = [
  {
    slug: 'livres',
    name: 'Livres',
    tagline: 'Littérature, sciences humaines, religion et jeunesse',
    children: [
      { slug: 'romans', name: 'Romans' },
      { slug: 'religion', name: 'Religion' },
      { slug: 'enfants', name: 'Jeunesse' },
      { slug: 'universitaire', name: 'Universitaire' },
      { slug: 'beaux-livres', name: 'Beaux livres' },
    ],
  },
  {
    slug: 'cahiers-papeterie',
    name: 'Cahiers & Papeterie',
    tagline: 'Papiers, carnets et reliures pour tous les jours',
    children: [
      { slug: 'cahiers', name: 'Cahiers' },
      { slug: 'carnets', name: 'Carnets & bullet journals' },
      { slug: 'blocs', name: 'Blocs-notes' },
      { slug: 'papier', name: 'Ramettes & papier' },
      { slug: 'agendas', name: 'Agendas' },
    ],
  },
  {
    slug: 'stylos-ecriture',
    name: 'Stylos & Écriture',
    tagline: 'De la bille quotidienne au stylo-plume de collection',
    children: [
      { slug: 'billes', name: 'Stylos à bille' },
      { slug: 'plumes', name: 'Stylos-plume' },
      { slug: 'feutres', name: 'Feutres & surligneurs' },
      { slug: 'crayons', name: 'Crayons & mines' },
      { slug: 'encres', name: 'Encres & recharges' },
    ],
  },
  {
    slug: 'fournitures-scolaires',
    name: 'Fournitures scolaires',
    tagline: 'La liste de rentrée, complète et en stock',
    children: [
      { slug: 'cartables', name: 'Cartables & trousses' },
      { slug: 'geometrie', name: 'Géométrie' },
      { slug: 'arts-plastiques', name: 'Arts plastiques' },
      { slug: 'colles-ciseaux', name: 'Colles & ciseaux' },
      { slug: 'packs-rentree', name: 'Packs de rentrée' },
    ],
  },
  {
    slug: 'bureau-rangement',
    name: 'Bureau & Rangement',
    tagline: "Classer, archiver et tenir un bureau qui respire",
    children: [
      { slug: 'classeurs', name: 'Classeurs & intercalaires' },
      { slug: 'archivage', name: 'Boîtes d’archives' },
      { slug: 'organisation', name: 'Organiseurs de bureau' },
      { slug: 'impression', name: 'Impression & toners' },
      { slug: 'lampes', name: 'Lampes de bureau' },
    ],
  },
];

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}

/**
 * Remonte d'un rayon de second niveau à son rayon principal.
 *
 * Un produit ne porte que sa catégorie fine (`romans`, `plumes`) ; la vitrine,
 * elle, raisonne par grande famille. Plutôt que de dupliquer la
 * correspondance ailleurs, on la déduit de l'arbre déclaré plus haut : il
 * reste la seule source de vérité.
 */
export function familyOf(categorySlug: string): Category | undefined {
  return CATEGORIES.find(
    (category) =>
      category.slug === categorySlug ||
      category.children.some((child) => child.slug === categorySlug),
  );
}

/* ------------------------------------------------------------------ */
/* Produits                                                            */
/* ------------------------------------------------------------------ */

export const PRODUCTS: Product[] = [
  {
    id: 'prd-001',
    slug: 'le-pain-nu',
    name: 'Le Pain nu',
    brand: 'Mohamed Choukri',
    categorySlug: 'romans',
    price: 8500,
    rating: 4.8,
    reviewCount: 214,
    inStock: true,
  },
  {
    id: 'prd-002',
    slug: 'la-nuit-sacree',
    name: 'La Nuit sacrée',
    brand: 'Tahar Ben Jelloun',
    categorySlug: 'romans',
    price: 9200,
    compareAtPrice: 11000,
    rating: 4.6,
    reviewCount: 168,
    inStock: true,
  },
  {
    id: 'prd-003',
    slug: 'coran-relie-cuir',
    name: 'Coran relié cuir, tranche dorée',
    brand: 'Dar Al Maarifa',
    categorySlug: 'religion',
    price: 28000,
    rating: 4.9,
    reviewCount: 402,
    inStock: true,
  },
  {
    id: 'prd-004',
    slug: 'atlas-du-maroc',
    name: 'Atlas illustré du Maroc',
    brand: 'Éditions Eddif',
    categorySlug: 'beaux-livres',
    price: 34000,
    rating: 4.7,
    reviewCount: 91,
    inStock: true,
  },
  {
    id: 'prd-005',
    slug: 'cahier-clairefontaine-96p',
    name: 'Cahier Clairefontaine 96 pages, seyès',
    brand: 'Clairefontaine',
    categorySlug: 'cahiers',
    price: 1800,
    rating: 4.5,
    reviewCount: 530,
    inStock: true,
  },
  {
    id: 'prd-006',
    slug: 'carnet-pointille-a5',
    name: 'Carnet pointillé A5, couverture toilée',
    brand: 'Clairefontaine',
    categorySlug: 'carnets',
    price: 7500,
    compareAtPrice: 9000,
    rating: 4.8,
    reviewCount: 147,
    inStock: true,
  },
  {
    id: 'prd-007',
    slug: 'stylo-bille-bic-cristal',
    name: 'Stylo bille BIC Cristal, boîte de 10',
    brand: 'BIC',
    categorySlug: 'billes',
    price: 4500,
    rating: 4.4,
    reviewCount: 812,
    inStock: true,
  },
  {
    id: 'prd-008',
    slug: 'stylo-plume-faber-castell',
    name: 'Stylo-plume Faber-Castell, plume acier',
    brand: 'Faber-Castell',
    categorySlug: 'plumes',
    price: 42000,
    rating: 4.9,
    reviewCount: 63,
    inStock: true,
  },
  {
    id: 'prd-009',
    slug: 'surligneurs-stabilo-boss',
    name: 'Surligneurs STABILO BOSS, pochette de 6',
    brand: 'STABILO',
    categorySlug: 'feutres',
    price: 8900,
    rating: 4.7,
    reviewCount: 391,
    inStock: true,
  },
  {
    id: 'prd-010',
    slug: 'crayons-couleur-faber-48',
    name: 'Crayons de couleur Faber-Castell, 48 teintes',
    brand: 'Faber-Castell',
    categorySlug: 'arts-plastiques',
    price: 26000,
    rating: 4.8,
    reviewCount: 205,
    inStock: false,
  },
  {
    id: 'prd-011',
    slug: 'cartable-maped-ergonomique',
    name: 'Cartable Maped ergonomique 38 cm',
    brand: 'Maped',
    categorySlug: 'cartables',
    price: 18000,
    compareAtPrice: 22000,
    rating: 4.3,
    reviewCount: 118,
    inStock: true,
  },
  {
    id: 'prd-012',
    slug: 'kit-geometrie-maped',
    name: 'Kit de géométrie Maped, 5 pièces',
    brand: 'Maped',
    categorySlug: 'geometrie',
    price: 5500,
    rating: 4.5,
    reviewCount: 274,
    inStock: true,
  },
  {
    id: 'prd-013',
    slug: 'classeur-levier-a4',
    name: 'Classeur à levier A4, dos 8 cm',
    brand: 'Clairefontaine',
    categorySlug: 'classeurs',
    price: 6500,
    rating: 4.2,
    reviewCount: 156,
    inStock: true,
  },
  {
    id: 'prd-014',
    slug: 'lampe-bureau-articulee',
    name: 'Lampe de bureau articulée, LED variable',
    brand: 'Maped',
    categorySlug: 'lampes',
    price: 32000,
    rating: 4.6,
    reviewCount: 74,
    inStock: true,
  },
  {
    id: 'prd-015',
    slug: 'ramette-a4-80g',
    name: 'Ramette A4 80 g, 500 feuilles',
    brand: 'Clairefontaine',
    categorySlug: 'papier',
    price: 5900,
    rating: 4.4,
    reviewCount: 620,
    inStock: true,
  },
];

/**
 * Recherche pour l'autocomplétion du header.
 *
 * Volontairement simple — comparaison sans accents ni casse sur le nom et la
 * marque. Le jour où le catalogue passe côté serveur, seule cette fonction
 * change ; le composant de recherche ne sait pas d'où viennent les résultats.
 */
export function searchProducts(query: string, limit = 6): Product[] {
  const needle = normalise(query.trim());
  if (needle.length < 2) return [];

  return PRODUCTS.filter((product) => {
    const haystack = normalise(`${product.name} ${product.brand}`);
    return haystack.includes(needle);
  }).slice(0, limit);
}

export function suggestedCategories(query: string, limit = 3): Category[] {
  const needle = normalise(query.trim());
  if (needle.length < 2) return [];

  return CATEGORIES.filter((category) => {
    const haystack = normalise(`${category.name} ${category.children.map((c) => c.name).join(' ')}`);
    return haystack.includes(needle);
  }).slice(0, limit);
}

function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
