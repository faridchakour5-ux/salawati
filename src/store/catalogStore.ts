import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { PRODUCTS } from '@/data/catalog';
import { STOCK_MOVEMENTS } from '@/data/seed';
import { Product, StockMovement, StockMovementType } from '@/domain/models';

import { persisted } from './persist';
import { useSyncStore } from './syncStore';

export interface CatalogState {
  products: Product[];
  movements: StockMovement[];
  /** Bumped whenever a pull-to-refresh completes; drives cache invalidation. */
  lastSyncedAt: string | null;
  refreshing: boolean;

  refresh: () => Promise<void>;
  upsertProduct: (product: Product) => void;
  archiveProduct: (id: string) => void;
  adjustStock: (input: {
    productId: string;
    type: StockMovementType;
    quantity: number;
    reason?: string;
    actor: string;
    storeId: string;
  }) => void;
  /** Decrements stock for a completed sale, recording one movement per line. */
  commitSale: (lines: { productId: string; quantity: number }[], actor: string, storeId: string) => void;
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      products: PRODUCTS,
      movements: STOCK_MOVEMENTS,
      lastSyncedAt: null,
      refreshing: false,

      async refresh() {
        set({ refreshing: true });
        /* Stands in for the network fetch. The offline queue is flushed first
           so local mutations always win over a stale server payload. */
        await useSyncStore.getState().flush();
        await new Promise((resolve) => setTimeout(resolve, 900));
        set({ refreshing: false, lastSyncedAt: new Date().toISOString() });
      },

      upsertProduct(product) {
        const products = get().products;
        const index = products.findIndex((p) => p.id === product.id);
        set({
          products:
            index === -1
              ? [product, ...products]
              : products.map((p) => (p.id === product.id ? product : p)),
        });
        useSyncStore.getState().enqueue({
          kind: 'product.upsert',
          label: `Produit « ${product.name} »`,
          payload: { id: product.id },
        });
      },

      archiveProduct(id) {
        set({
          products: get().products.map((p) => (p.id === id ? { ...p, active: false } : p)),
        });
        useSyncStore.getState().enqueue({
          kind: 'product.archive',
          label: 'Archivage produit',
          payload: { id },
        });
      },

      adjustStock({ productId, type, quantity, reason, actor, storeId }) {
        const products = get().products;
        const product = products.find((p) => p.id === productId);
        if (!product) return;

        const nextStock = Math.max(0, product.stock + quantity);
        const movement: StockMovement = {
          id: `mov-${Date.now()}-${productId}`,
          productId,
          productName: product.name,
          type,
          quantity,
          balanceAfter: nextStock,
          reason,
          actor,
          storeId,
          createdAt: new Date().toISOString(),
        };

        set({
          products: products.map((p) => (p.id === productId ? { ...p, stock: nextStock } : p)),
          movements: [movement, ...get().movements],
        });

        useSyncStore.getState().enqueue({
          kind: 'stock.movement',
          label: `${quantity > 0 ? 'Entrée' : 'Sortie'} · ${product.name}`,
          payload: { productId, quantity, type },
        });
      },

      commitSale(lines, actor, storeId) {
        for (const line of lines) {
          get().adjustStock({
            productId: line.productId,
            type: 'sale',
            quantity: -line.quantity,
            reason: 'Vente',
            actor,
            storeId,
          });
        }
      },
    }),
    persisted<CatalogState>('catalog', {
      partialize: (state) => ({
        products: state.products,
        movements: state.movements.slice(0, 200),
        lastSyncedAt: state.lastSyncedAt,
      }),
      /**
       * Fixtures evolve between releases. Merging the persisted product list
       * over the shipped one keeps user edits while picking up new seed items.
       */
      merge: (persistedState, current) => {
        const incoming = persistedState as Partial<CatalogState> | undefined;
        if (!incoming?.products) return { ...current, ...incoming };
        const byId = new Map(incoming.products.map((p) => [p.id, p]));
        return {
          ...current,
          ...incoming,
          products: PRODUCTS.map((p) => byId.get(p.id) ?? p).concat(
            incoming.products.filter((p) => !PRODUCTS.some((seed) => seed.id === p.id)),
          ),
        };
      },
    }),
  ),
);

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export const useProducts = () => useCatalogStore((s) => s.products);

export function useProduct(id: string | undefined): Product | undefined {
  return useCatalogStore((s) => (id ? s.products.find((p) => p.id === id) : undefined));
}

export function useMovementsFor(productId: string): StockMovement[] {
  return useCatalogStore((s) => s.movements.filter((m) => m.productId === productId));
}
