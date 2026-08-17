'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Product } from '@/lib/catalog';

/**
 * Panier global.
 *
 * Zustand plutôt qu'un contexte React : le badge du header, le mini-aperçu et
 * la future page panier lisent tous le même état sans qu'on ait à faire
 * remonter des props à travers la moitié de l'arbre. `persist` recopie le
 * panier dans le localStorage, donc un rafraîchissement de page ne le vide pas.
 */

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  unitPrice: number;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  /**
   * Marqueur d'animation : passe à l'identifiant du produit qu'on vient
   * d'ajouter, puis revient à null. C'est ce qui déclenche le rebond du badge
   * du panier sans que le composant ait à deviner ce qui a changé.
   */
  lastAdded: string | null;
  add: (product: Product, quantity?: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  clearLastAdded: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      lastAdded: null,

      add: (product, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find((line) => line.productId === product.id);
          const lines = existing
            ? state.lines.map((line) =>
                line.productId === product.id
                  ? { ...line, quantity: line.quantity + quantity }
                  : line,
              )
            : [
                ...state.lines,
                {
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  brand: product.brand,
                  unitPrice: product.price,
                  quantity,
                },
              ];
          return { lines, lastAdded: product.id };
        }),

      remove: (productId) =>
        set((state) => ({ lines: state.lines.filter((line) => line.productId !== productId) })),

      setQuantity: (productId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((line) => line.productId !== productId)
              : state.lines.map((line) =>
                  line.productId === productId ? { ...line, quantity } : line,
                ),
        })),

      clear: () => set({ lines: [], lastAdded: null }),
      clearLastAdded: () => set({ lastAdded: null }),
    }),
    {
      name: 'salawati.cart',
      storage: createJSONStorage(() => localStorage),
      /* `lastAdded` est un état d'animation, pas une donnée : on ne le persiste pas. */
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
);

/* ------------------------------------------------------------------ */
/* Sélecteurs dérivés                                                  */
/* ------------------------------------------------------------------ */

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0);
}
