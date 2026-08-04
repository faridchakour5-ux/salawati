import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persisted } from './persist';

/** How many product ids we keep in the “vus récemment” rail. */
const RECENT_LIMIT = 20;
const SEARCH_HISTORY_LIMIT = 12;
const COMPARE_LIMIT = 4;

export interface UserDataState {
  favorites: string[];
  wishlist: string[];
  compare: string[];
  recentlyViewed: string[];
  searchHistory: string[];

  toggleFavorite: (productId: string) => boolean;
  isFavorite: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  toggleCompare: (productId: string) => { ok: boolean; message?: string };
  clearCompare: () => void;
  markViewed: (productId: string) => void;
  pushSearch: (term: string) => void;
  removeSearch: (term: string) => void;
  clearSearchHistory: () => void;
}

/**
 * Everything the customer accumulates while browsing.
 *
 * Deliberately separate from `authStore`: this survives sign-out (a guest can
 * build a wishlist and keep it after registering) and it is the only store
 * that changes on nearly every screen, so isolating it keeps re-renders local.
 */
export const useUserDataStore = create<UserDataState>()(
  persist(
    (set, get) => ({
      favorites: [],
      wishlist: [],
      compare: [],
      recentlyViewed: [],
      searchHistory: [],

      toggleFavorite(productId) {
        const favorites = get().favorites;
        const active = favorites.includes(productId);
        set({
          favorites: active ? favorites.filter((id) => id !== productId) : [productId, ...favorites],
        });
        return !active;
      },

      isFavorite(productId) {
        return get().favorites.includes(productId);
      },

      toggleWishlist(productId) {
        const wishlist = get().wishlist;
        set({
          wishlist: wishlist.includes(productId)
            ? wishlist.filter((id) => id !== productId)
            : [productId, ...wishlist],
        });
      },

      toggleCompare(productId) {
        const compare = get().compare;
        if (compare.includes(productId)) {
          set({ compare: compare.filter((id) => id !== productId) });
          return { ok: true };
        }
        if (compare.length >= COMPARE_LIMIT) {
          return { ok: false, message: `Vous ne pouvez comparer que ${COMPARE_LIMIT} produits à la fois.` };
        }
        set({ compare: [...compare, productId] });
        return { ok: true };
      },

      clearCompare() {
        set({ compare: [] });
      },

      markViewed(productId) {
        const recent = get().recentlyViewed.filter((id) => id !== productId);
        set({ recentlyViewed: [productId, ...recent].slice(0, RECENT_LIMIT) });
      },

      pushSearch(term) {
        const clean = term.trim();
        if (clean.length < 2) return;
        const history = get().searchHistory.filter(
          (t) => t.toLowerCase() !== clean.toLowerCase(),
        );
        set({ searchHistory: [clean, ...history].slice(0, SEARCH_HISTORY_LIMIT) });
      },

      removeSearch(term) {
        set({ searchHistory: get().searchHistory.filter((t) => t !== term) });
      },

      clearSearchHistory() {
        set({ searchHistory: [] });
      },
    }),
    persisted<UserDataState>('user-data'),
  ),
);

export const useFavorites = () => useUserDataStore((s) => s.favorites);
export const useIsFavorite = (productId: string) =>
  useUserDataStore((s) => s.favorites.includes(productId));
export const useCompareList = () => useUserDataStore((s) => s.compare);
