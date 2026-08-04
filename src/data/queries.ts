import { Product, ProductTag, discountPercent } from '@/domain/models';
import { SearchField, scoreFields } from '@/utils/search';

import { categoryTreeIds } from './catalog';

export type SortKey = 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'popular';

export interface CatalogFilters {
  query?: string;
  categoryId?: string;
  brandIds?: string[];
  tags?: ProductTag[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  language?: 'ar' | 'fr' | 'en';
  sort?: SortKey;
}

/**
 * Single entry point for every catalogue read.
 *
 * Search, category pages, rails and the admin table all go through here, so
 * “ce produit est en stock” means the same thing everywhere and a change to
 * relevance ranking lands in one place.
 */
export function queryProducts(products: Product[], filters: CatalogFilters = {}): Product[] {
  const {
    query,
    categoryId,
    brandIds,
    tags,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly,
    onSaleOnly,
    language,
    sort = query ? 'relevance' : 'popular',
  } = filters;

  const categoryScope = categoryId ? categoryTreeIds(categoryId) : null;

  const scored = products
    .filter((product) => {
      if (!product.active) return false;
      if (categoryScope && !categoryScope.includes(product.categoryId)) return false;
      if (brandIds?.length && !brandIds.includes(product.brandId)) return false;
      if (tags?.length && !tags.some((tag) => product.tags.includes(tag))) return false;
      if (minPrice !== undefined && product.price < minPrice) return false;
      if (maxPrice !== undefined && product.price > maxPrice) return false;
      if (minRating !== undefined && product.rating < minRating) return false;
      if (inStockOnly && product.stock <= 0) return false;
      if (onSaleOnly && !product.compareAtPrice) return false;
      if (language && product.language !== language) return false;
      return true;
    })
    .map((product) => ({ product, score: query ? scoreFields(query, fieldsOf(product)) : 1 }))
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => {
    switch (sort) {
      case 'price-asc':
        return a.product.price - b.product.price;
      case 'price-desc':
        return b.product.price - a.product.price;
      case 'rating':
        return b.product.rating - a.product.rating;
      case 'newest':
        return new Date(b.product.createdAt).getTime() - new Date(a.product.createdAt).getTime();
      case 'popular':
        return b.product.soldCount - a.product.soldCount;
      case 'relevance':
      default:
        /* Ties on relevance fall back to popularity — a sensible default when
           two records match the query equally well. */
        return b.score - a.score || b.product.soldCount - a.product.soldCount;
    }
  });

  return scored.map((entry) => entry.product);
}

function fieldsOf(product: Product): SearchField[] {
  return [
    { value: product.name, weight: 3 },
    { value: product.author ?? '', weight: 2.5 },
    { value: product.subtitle ?? '', weight: 1.5 },
    { value: product.sku, weight: 2 },
    { value: product.barcode, weight: 3 },
    { value: product.description, weight: 0.6 },
  ];
}

/* ------------------------------------------------------------------ */
/* Home rails                                                          */
/* ------------------------------------------------------------------ */

export function popularProducts(products: Product[], limit = 10): Product[] {
  return [...products]
    .filter((p) => p.active && p.tags.includes('populaire'))
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, limit);
}

export function newArrivals(products: Product[], limit = 10): Product[] {
  return [...products]
    .filter((p) => p.active)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export function bestSellers(products: Product[], limit = 10): Product[] {
  return [...products]
    .filter((p) => p.active)
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, limit);
}

export function onSale(products: Product[], limit = 12): Product[] {
  return [...products]
    .filter((p) => p.active && p.compareAtPrice)
    .sort((a, b) => (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0))
    .slice(0, limit);
}

/**
 * “Recommandé pour vous”.
 *
 * A content-based pass over what the shopper has already looked at or saved:
 * same category or same author scores highest, then rating. No server, no
 * cold-start problem, and it works offline — which is the point.
 */
export function recommendedFor(
  products: Product[],
  signals: { recentlyViewed: string[]; favorites: string[] },
  limit = 10,
): Product[] {
  const seen = new Set([...signals.recentlyViewed, ...signals.favorites]);
  const seeds = products.filter((p) => seen.has(p.id));

  if (seeds.length === 0) {
    return [...products]
      .filter((p) => p.active && p.tags.includes('recommande'))
      .slice(0, limit);
  }

  const categoryWeights = new Map<string, number>();
  const authorWeights = new Map<string, number>();
  for (const seed of seeds) {
    categoryWeights.set(seed.categoryId, (categoryWeights.get(seed.categoryId) ?? 0) + 1);
    if (seed.author) authorWeights.set(seed.author, (authorWeights.get(seed.author) ?? 0) + 2);
  }

  return [...products]
    .filter((p) => p.active && !seen.has(p.id))
    .map((product) => ({
      product,
      score:
        (categoryWeights.get(product.categoryId) ?? 0) * 2 +
        (product.author ? (authorWeights.get(product.author) ?? 0) : 0) +
        product.rating / 2 +
        (product.tags.includes('recommande') ? 1.5 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.product);
}

/** Same category, close price band — the “vous aimerez aussi” strip. */
export function similarTo(products: Product[], product: Product, limit = 8): Product[] {
  return products
    .filter((p) => p.id !== product.id && p.active && p.categoryId === product.categoryId)
    .sort(
      (a, b) =>
        Math.abs(a.price - product.price) - Math.abs(b.price - product.price) ||
        b.rating - a.rating,
    )
    .slice(0, limit);
}

/** Search suggestions: product names plus the authors behind them. */
export function suggestionsFor(products: Product[], query: string, limit = 6): string[] {
  if (query.trim().length < 2) return [];
  const pool = new Set<string>();
  for (const product of queryProducts(products, { query, sort: 'relevance' })) {
    pool.add(product.name);
    if (product.author) pool.add(product.author);
    if (pool.size >= limit) break;
  }
  return [...pool].slice(0, limit);
}
