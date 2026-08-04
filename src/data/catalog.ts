import {
  Brand,
  Category,
  Product,
  ProductReview,
  ProductTag,
} from '@/domain/models';
import {
  daysAgo,
  hashString,
  makeBarcode,
  makeRng,
  rngBool,
  rngInt,
  rngPick,
} from '@/utils/random';

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export const CATEGORIES: Category[] = [
  { id: 'cat-livres', slug: 'livres', name: 'Livres', parentId: null, icon: 'book-outline', accent: '#10307E', productCount: 0, order: 1 },
  { id: 'cat-romans', slug: 'romans', name: 'Romans', parentId: 'cat-livres', icon: 'library-outline', accent: '#3E57A3', productCount: 0, order: 2 },
  { id: 'cat-religion', slug: 'religion', name: 'Religion', parentId: 'cat-livres', icon: 'moon-outline', accent: '#0B7A62', productCount: 0, order: 3 },
  { id: 'cat-enfants', slug: 'enfants', name: 'Enfants', parentId: 'cat-livres', icon: 'happy-outline', accent: '#E8112D', productCount: 0, order: 4 },
  { id: 'cat-scolaire', slug: 'scolaire', name: 'Scolaire', parentId: 'cat-livres', icon: 'school-outline', accent: '#B06713', productCount: 0, order: 5 },
  { id: 'cat-universitaire', slug: 'universitaire', name: 'Universitaire', parentId: 'cat-livres', icon: 'ribbon-outline', accent: '#7C5CE6', productCount: 0, order: 6 },
  { id: 'cat-papeterie', slug: 'papeterie', name: 'Papeterie', parentId: null, icon: 'documents-outline', accent: '#0B2464', productCount: 0, order: 7 },
  { id: 'cat-stylos', slug: 'stylos', name: 'Stylos', parentId: 'cat-papeterie', icon: 'pencil-outline', accent: '#2049A8', productCount: 0, order: 8 },
  { id: 'cat-cahiers', slug: 'cahiers', name: 'Cahiers', parentId: 'cat-papeterie', icon: 'reader-outline', accent: '#186B45', productCount: 0, order: 9 },
  { id: 'cat-fournitures', slug: 'fournitures', name: 'Fournitures', parentId: 'cat-papeterie', icon: 'briefcase-outline', accent: '#8E0618', productCount: 0, order: 10 },
];

export const ROOT_CATEGORIES = CATEGORIES.filter((c) => c.parentId === null);

export function childrenOf(categoryId: string): Category[] {
  return CATEGORIES.filter((c) => c.parentId === categoryId);
}

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

/** A category plus every descendant — used when filtering the catalogue. */
export function categoryTreeIds(id: string): string[] {
  return [id, ...CATEGORIES.filter((c) => c.parentId === id).map((c) => c.id)];
}

/* ------------------------------------------------------------------ */
/* Brands (publishers & manufacturers)                                 */
/* ------------------------------------------------------------------ */

export const BRANDS: Brand[] = [
  { id: 'brd-gallimard', name: 'Gallimard', kind: 'publisher', productCount: 0, accent: '#10307E' },
  { id: 'brd-seuil', name: 'Le Seuil', kind: 'publisher', productCount: 0, accent: '#0B7A62' },
  { id: 'brd-hachette', name: 'Hachette', kind: 'publisher', productCount: 0, accent: '#E8112D' },
  { id: 'brd-dar-almaarifa', name: 'Dar Al Maarifa', kind: 'publisher', productCount: 0, accent: '#B06713' },
  { id: 'brd-nathan', name: 'Nathan', kind: 'publisher', productCount: 0, accent: '#7C5CE6' },
  { id: 'brd-eddif', name: 'Éditions Eddif', kind: 'publisher', productCount: 0, accent: '#2049A8' },
  { id: 'brd-bic', name: 'BIC', kind: 'manufacturer', productCount: 0, accent: '#0B2464' },
  { id: 'brd-stabilo', name: 'STABILO', kind: 'manufacturer', productCount: 0, accent: '#F0A431' },
  { id: 'brd-clairefontaine', name: 'Clairefontaine', kind: 'manufacturer', productCount: 0, accent: '#186B45' },
  { id: 'brd-maped', name: 'Maped', kind: 'manufacturer', productCount: 0, accent: '#8E0618' },
  { id: 'brd-faber', name: 'Faber-Castell', kind: 'manufacturer', productCount: 0, accent: '#3E57A3' },
];

export function brandById(id: string): Brand | undefined {
  return BRANDS.find((b) => b.id === id);
}

/* ------------------------------------------------------------------ */
/* Product seeds                                                       */
/* ------------------------------------------------------------------ */

interface ProductSeed {
  name: string;
  subtitle?: string;
  author?: string;
  categoryId: string;
  brandId: string;
  /** Price in dirhams — converted to centimes by the builder. */
  price: number;
  /** Discount percentage; omit for full price. */
  off?: number;
  language?: 'ar' | 'fr' | 'en';
  pages?: number;
  year?: number;
  tags?: ProductTag[];
  /** Force a stock level; otherwise derived from the seed. */
  stock?: number;
}

const BOOK_SEEDS: ProductSeed[] = [
  { name: "L'Enfant de sable", author: 'Tahar Ben Jelloun', categoryId: 'cat-romans', brandId: 'brd-seuil', price: 98, language: 'fr', pages: 208, year: 1985, tags: ['meilleure-vente', 'populaire'] },
  { name: 'La Nuit sacrée', author: 'Tahar Ben Jelloun', categoryId: 'cat-romans', brandId: 'brd-seuil', price: 105, off: 20, language: 'fr', pages: 192, year: 1987, tags: ['promo'] },
  { name: 'Le Pain nu', author: 'Mohamed Choukri', categoryId: 'cat-romans', brandId: 'brd-eddif', price: 85, language: 'fr', pages: 176, year: 1980, tags: ['populaire'] },
  { name: 'Le Passé simple', author: 'Driss Chraïbi', categoryId: 'cat-romans', brandId: 'brd-gallimard', price: 92, language: 'fr', pages: 272, year: 1954 },
  { name: 'La Civilisation, ma Mère !', author: 'Driss Chraïbi', categoryId: 'cat-romans', brandId: 'brd-gallimard', price: 76, off: 15, language: 'fr', pages: 184, year: 1972, tags: ['promo', 'recommande'] },
  { name: 'Les Yeux baissés', author: 'Tahar Ben Jelloun', categoryId: 'cat-romans', brandId: 'brd-seuil', price: 88, language: 'fr', pages: 296, year: 1991 },
  { name: 'Le Petit Prince', author: 'Antoine de Saint-Exupéry', categoryId: 'cat-enfants', brandId: 'brd-gallimard', price: 65, language: 'fr', pages: 96, year: 1943, tags: ['meilleure-vente', 'populaire', 'recommande'] },
  { name: "L'Étranger", author: 'Albert Camus', categoryId: 'cat-romans', brandId: 'brd-gallimard', price: 72, language: 'fr', pages: 184, year: 1942, tags: ['meilleure-vente'] },
  { name: 'La Peste', author: 'Albert Camus', categoryId: 'cat-romans', brandId: 'brd-gallimard', price: 89, language: 'fr', pages: 288, year: 1947, tags: ['populaire'] },
  { name: 'Kalila wa Dimna', subtitle: 'كليلة ودمنة', author: 'Ibn Al-Muqaffa', categoryId: 'cat-romans', brandId: 'brd-dar-almaarifa', price: 110, language: 'ar', pages: 320, tags: ['exclusivite'] },
  { name: 'Le Coran — édition bilingue', subtitle: 'القرآن الكريم', categoryId: 'cat-religion', brandId: 'brd-dar-almaarifa', price: 180, language: 'ar', pages: 604, tags: ['meilleure-vente', 'populaire'] },
  { name: 'Riyad As-Salihin', subtitle: 'رياض الصالحين', author: 'Imam An-Nawawi', categoryId: 'cat-religion', brandId: 'brd-dar-almaarifa', price: 145, off: 18, language: 'ar', pages: 720, tags: ['promo'] },
  { name: 'La Vie du Prophète', subtitle: 'السيرة النبوية', author: 'Ibn Hicham', categoryId: 'cat-religion', brandId: 'brd-dar-almaarifa', price: 165, language: 'ar', pages: 560 },
  { name: 'Les 40 Hadiths Nawawi', author: 'Imam An-Nawawi', categoryId: 'cat-religion', brandId: 'brd-dar-almaarifa', price: 55, language: 'ar', pages: 128, tags: ['recommande'] },
  { name: 'Invocations du matin et du soir', categoryId: 'cat-religion', brandId: 'brd-dar-almaarifa', price: 38, language: 'ar', pages: 96, tags: ['populaire'] },
  { name: 'Mon premier imagier', subtitle: '250 mots illustrés', categoryId: 'cat-enfants', brandId: 'brd-nathan', price: 72, language: 'fr', pages: 48, tags: ['nouveaute'] },
  { name: 'Contes des Mille et Une Nuits', subtitle: 'Édition illustrée', categoryId: 'cat-enfants', brandId: 'brd-hachette', price: 128, off: 25, language: 'fr', pages: 224, tags: ['promo', 'meilleure-vente'] },
  { name: "J'apprends l'alphabet arabe", categoryId: 'cat-enfants', brandId: 'brd-dar-almaarifa', price: 45, language: 'ar', pages: 64, tags: ['nouveaute', 'recommande'] },
  { name: 'Le Petit Chaperon rouge', subtitle: 'Livre pop-up', categoryId: 'cat-enfants', brandId: 'brd-nathan', price: 95, language: 'fr', pages: 24, tags: ['nouveaute'] },
  { name: 'Atlas junior du monde', categoryId: 'cat-enfants', brandId: 'brd-nathan', price: 138, language: 'fr', pages: 128 },
  { name: 'Mathématiques 1re année Bac', subtitle: 'Sciences maths', categoryId: 'cat-scolaire', brandId: 'brd-hachette', price: 120, language: 'fr', pages: 320, tags: ['meilleure-vente'] },
  { name: 'Physique-Chimie 2e année Bac', categoryId: 'cat-scolaire', brandId: 'brd-hachette', price: 135, off: 12, language: 'fr', pages: 352, tags: ['promo'] },
  { name: 'Français — Le Bac en fiches', categoryId: 'cat-scolaire', brandId: 'brd-nathan', price: 88, language: 'fr', pages: 192, tags: ['populaire'] },
  { name: 'SVT Tronc commun', categoryId: 'cat-scolaire', brandId: 'brd-hachette', price: 110, language: 'fr', pages: 288 },
  { name: 'Anglais 3e année collège', subtitle: 'Workbook + audio', categoryId: 'cat-scolaire', brandId: 'brd-nathan', price: 95, language: 'en', pages: 176, tags: ['nouveaute'] },
  { name: 'Cahier de vacances CE2', categoryId: 'cat-scolaire', brandId: 'brd-nathan', price: 48, off: 30, language: 'fr', pages: 96, tags: ['promo'] },
  { name: 'Droit des obligations', subtitle: 'Manuel universitaire', categoryId: 'cat-universitaire', brandId: 'brd-eddif', price: 265, language: 'fr', pages: 640 },
  { name: 'Économie générale et statistique', categoryId: 'cat-universitaire', brandId: 'brd-eddif', price: 220, off: 15, language: 'fr', pages: 512, tags: ['promo', 'recommande'] },
  { name: 'Algorithmique & structures de données', categoryId: 'cat-universitaire', brandId: 'brd-hachette', price: 310, language: 'fr', pages: 704, tags: ['nouveaute', 'exclusivite'] },
  { name: 'Comptabilité générale marocaine', categoryId: 'cat-universitaire', brandId: 'brd-eddif', price: 245, language: 'fr', pages: 480, tags: ['meilleure-vente'] },
  { name: 'Anatomie humaine — Tome 1', categoryId: 'cat-universitaire', brandId: 'brd-hachette', price: 480, language: 'fr', pages: 892, tags: ['exclusivite'] },
  { name: 'Marketing digital 2026', categoryId: 'cat-universitaire', brandId: 'brd-eddif', price: 285, language: 'fr', pages: 384, tags: ['nouveaute'] },
];

const STATIONERY_SEEDS: ProductSeed[] = [
  { name: 'Stylo bille BIC Cristal', subtitle: 'Lot de 10 — bleu', categoryId: 'cat-stylos', brandId: 'brd-bic', price: 35, tags: ['meilleure-vente', 'populaire'] },
  { name: 'Stylo gel STABILO Palette', subtitle: 'Pointe 0,4 mm', categoryId: 'cat-stylos', brandId: 'brd-stabilo', price: 22, tags: ['populaire'] },
  { name: 'Surligneurs STABILO BOSS', subtitle: 'Pochette de 6 pastel', categoryId: 'cat-stylos', brandId: 'brd-stabilo', price: 78, off: 20, tags: ['promo', 'meilleure-vente'] },
  { name: 'Stylo plume Faber-Castell', subtitle: 'Corps métal + 2 cartouches', categoryId: 'cat-stylos', brandId: 'brd-faber', price: 210, tags: ['exclusivite'] },
  { name: 'Crayons de couleur Faber-Castell', subtitle: 'Boîte de 24', categoryId: 'cat-stylos', brandId: 'brd-faber', price: 96, tags: ['recommande'] },
  { name: 'Marqueur permanent BIC', subtitle: 'Lot de 4 couleurs', categoryId: 'cat-stylos', brandId: 'brd-bic', price: 42, tags: ['nouveaute'] },
  { name: 'Cahier Clairefontaine 96 p.', subtitle: 'Seyès — A4', categoryId: 'cat-cahiers', brandId: 'brd-clairefontaine', price: 18, tags: ['meilleure-vente', 'populaire'] },
  { name: 'Cahier de textes Clairefontaine', categoryId: 'cat-cahiers', brandId: 'brd-clairefontaine', price: 34, tags: ['populaire'] },
  { name: 'Bloc-notes spirale A5', subtitle: 'Lot de 3 — 180 pages', categoryId: 'cat-cahiers', brandId: 'brd-clairefontaine', price: 65, off: 18, tags: ['promo'] },
  { name: 'Carnet Moleskine-style', subtitle: 'Couverture rigide, A5 pointillé', categoryId: 'cat-cahiers', brandId: 'brd-clairefontaine', price: 120, tags: ['nouveaute', 'recommande'] },
  { name: 'Classeur A4 4 anneaux', subtitle: 'Dos 40 mm', categoryId: 'cat-cahiers', brandId: 'brd-maped', price: 45 },
  { name: 'Ramette papier A4 80 g', subtitle: '500 feuilles', categoryId: 'cat-fournitures', brandId: 'brd-clairefontaine', price: 58, tags: ['meilleure-vente'] },
  { name: 'Trousse scolaire 2 compartiments', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 68, off: 25, tags: ['promo'] },
  { name: 'Kit géométrie Maped', subtitle: 'Règle, équerre, rapporteur, compas', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 52, tags: ['recommande', 'populaire'] },
  { name: 'Calculatrice scientifique', subtitle: '240 fonctions — lycée', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 185, tags: ['meilleure-vente'] },
  { name: 'Colle en bâton 21 g', subtitle: 'Lot de 3', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 26 },
  { name: 'Ciseaux scolaires bouts ronds', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 19 },
  { name: 'Cartable ergonomique 38 cm', subtitle: 'Dos matelassé', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 340, off: 22, tags: ['promo', 'nouveaute'] },
  { name: 'Agenda scolaire 2026-2027', categoryId: 'cat-fournitures', brandId: 'brd-clairefontaine', price: 72, tags: ['nouveaute'] },
  { name: 'Tableau blanc magnétique 60×90', categoryId: 'cat-fournitures', brandId: 'brd-maped', price: 265, tags: ['exclusivite'] },
];

/* ------------------------------------------------------------------ */
/* Review fixtures                                                     */
/* ------------------------------------------------------------------ */

const REVIEW_AUTHORS = [
  'Yasmine B.', 'Omar T.', 'Salma R.', 'Karim H.', 'Nadia E.', 'Youssef M.',
  'Imane K.', 'Réda A.', 'Sofia L.', 'Mehdi Z.', 'Hajar N.', 'Anas F.',
];

const REVIEW_SNIPPETS: [title: string, body: string][] = [
  ['Parfait', 'Livraison rapide et produit conforme à la description. Je recommande sans hésiter.'],
  ['Très bonne qualité', "La finition est soignée, on sent la différence avec les produits d'entrée de gamme."],
  ['Bon rapport qualité-prix', "Rien à redire pour ce prix. J'en ai repris un deuxième pour ma sœur."],
  ['Conforme', 'Commandé pour la rentrée, tout est arrivé en bon état et bien emballé.'],
  ['Je recommande', 'Deuxième achat sur Salawati, toujours au rendez-vous. Le retrait en magasin est pratique.'],
  ['Correct', 'Le produit fait le travail, l’emballage aurait pu être un peu plus protecteur.'],
  ['Excellent', 'Exactement ce que je cherchais. Le service client a répondu en moins d’une heure.'],
];

function buildReviews(seedKey: string, count: number, targetRating: number): ProductReview[] {
  const rng = makeRng(hashString(`${seedKey}:reviews`));
  const shown = Math.min(count, 6);
  return Array.from({ length: shown }, (_, i) => {
    const [title, body] = rngPick(rng, REVIEW_SNIPPETS);
    /* Cluster ratings around the product's average so the histogram is coherent. */
    const jitter = rngInt(rng, -1, 1);
    const rating = Math.max(1, Math.min(5, Math.round(targetRating) + (i === 0 ? 0 : jitter)));
    return {
      id: `${seedKey}-rev-${i}`,
      author: rngPick(rng, REVIEW_AUTHORS),
      rating,
      title,
      body,
      createdAt: daysAgo(rngInt(rng, 2, 220)),
      verifiedPurchase: rngBool(rng, 0.78),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Builder                                                             */
/* ------------------------------------------------------------------ */

const SHELF_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];

function buildProduct(seed: ProductSeed, index: number, kind: 'book' | 'stationery'): Product {
  const id = `prd-${String(index + 1).padStart(3, '0')}`;
  const rng = makeRng(hashString(id + seed.name));

  const price = Math.round(seed.price * 100);
  const compareAtPrice = seed.off ? Math.round(price / (1 - seed.off / 100)) : undefined;

  const lowStockThreshold = kind === 'book' ? 8 : 15;

  /* Stock levels are seeded on a fixed cadence rather than at random: the
     dashboard, the reorder suggestions and the alert badges all need a
     predictable number of ruptures and low-stock items to point at, on every
     device and every launch. */
  const stock =
    seed.stock ??
    (index % 13 === 4
      ? 0
      : index % 7 === 3
        ? rngInt(rng, 1, lowStockThreshold)
        : rngInt(rng, lowStockThreshold + 6, 140));

  const rating = Math.round((3.6 + rng() * 1.4) * 10) / 10;
  const reviewCount = rngInt(rng, 4, 380);

  const tags: ProductTag[] = [...(seed.tags ?? [])];
  if (compareAtPrice && !tags.includes('promo')) tags.push('promo');

  return {
    id,
    sku: `${kind === 'book' ? 'LIV' : 'PAP'}-${String(index + 1).padStart(4, '0')}`,
    barcode: makeBarcode(rng, kind === 'book' ? '978' : '611'),
    kind,
    name: seed.name,
    subtitle: seed.subtitle,
    description: buildDescription(seed, kind),
    categoryId: seed.categoryId,
    brandId: seed.brandId,
    author: seed.author,
    language: seed.language,
    pageCount: seed.pages,
    publishedYear: seed.year,

    price,
    compareAtPrice,
    costPrice: Math.round(price * (kind === 'book' ? 0.62 : 0.55)),
    taxRate: kind === 'book' ? 0 : 0.2,

    stock,
    lowStockThreshold,
    shelf: `${rngPick(rng, SHELF_ROWS)}${rngInt(rng, 1, 12)}-${rngInt(rng, 1, 6)}`,

    rating,
    reviewCount,
    reviews: buildReviews(id, reviewCount, rating),

    tags,
    createdAt: daysAgo(rngInt(rng, 1, 400)),
    soldCount: rngInt(rng, 5, 900),
    active: true,
  };
}

function buildDescription(seed: ProductSeed, kind: 'book' | 'stationery'): string {
  if (kind === 'book') {
    const author = seed.author ? ` de ${seed.author}` : '';
    const pages = seed.pages ? ` ${seed.pages} pages` : '';
    const year = seed.year ? `, paru en ${seed.year}` : '';
    return `« ${seed.name} »${author} est disponible en stock à la librairie Salawati.${pages}${year}. Édition originale, papier bouffant, couverture souple. Retrait en magasin sous 1 h ou livraison à domicile partout au Maroc.`;
  }
  return `${seed.name}${seed.subtitle ? ` — ${seed.subtitle}` : ''}. Sélectionné par nos équipes pour sa robustesse et son rapport qualité-prix, ce produit fait partie de notre gamme rentrée scolaire. Garantie satisfait ou remboursé sous 14 jours.`;
}

/* ------------------------------------------------------------------ */
/* Assembled catalogue                                                 */
/* ------------------------------------------------------------------ */

export const PRODUCTS: Product[] = [
  ...BOOK_SEEDS.map((seed, i) => buildProduct(seed, i, 'book')),
  ...STATIONERY_SEEDS.map((seed, i) => buildProduct(seed, BOOK_SEEDS.length + i, 'stationery')),
];

/* Back-fill the denormalised counters now that the catalogue exists. */
for (const category of CATEGORIES) {
  const ids = categoryTreeIds(category.id);
  category.productCount = PRODUCTS.filter((p) => ids.includes(p.categoryId)).length;
}
for (const brand of BRANDS) {
  brand.productCount = PRODUCTS.filter((p) => p.brandId === brand.id).length;
}

export function productById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function productByBarcode(barcode: string): Product | undefined {
  return PRODUCTS.find((p) => p.barcode === barcode);
}
