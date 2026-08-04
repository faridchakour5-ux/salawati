import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persisted } from './persist';

export type MutationKind =
  | 'product.upsert'
  | 'product.archive'
  | 'stock.movement'
  | 'order.create'
  | 'order.status'
  | 'chat.message';

export interface QueuedMutation {
  id: string;
  kind: MutationKind;
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

export interface SyncState {
  /** Mutations made while offline, replayed in order once connectivity returns. */
  queue: QueuedMutation[];
  online: boolean;
  syncing: boolean;
  lastSyncAt: string | null;
  /** Set when the last flush failed, so the UI can offer a manual retry. */
  lastError: string | null;

  setOnline: (online: boolean) => void;
  enqueue: (mutation: Omit<QueuedMutation, 'id' | 'createdAt' | 'attempts'>) => void;
  flush: () => Promise<void>;
  clear: () => void;
}

/**
 * Offline outbox.
 *
 * Every write in the app funnels through `enqueue`, so the UI is optimistic by
 * construction: local state updates immediately, the mutation waits here, and
 * `flush` replays it when the device is back online. Replacing the fake
 * transport in `flush` with a real HTTP client is the only change needed to
 * put this in front of a live backend.
 */
export const useSyncStore = create<SyncState>()(
  persist(
    (set, get) => ({
      queue: [],
      online: true,
      syncing: false,
      lastSyncAt: null,
      lastError: null,

      setOnline(online) {
        const wasOffline = !get().online;
        set({ online });
        if (online && wasOffline && get().queue.length > 0) {
          void get().flush();
        }
      },

      enqueue(mutation) {
        set({
          queue: [
            ...get().queue,
            {
              ...mutation,
              id: `mut-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
              createdAt: new Date().toISOString(),
              attempts: 0,
            },
          ],
        });
        /* When we are online there is no reason to make the user wait. */
        if (get().online) void get().flush();
      },

      async flush() {
        const { queue, online, syncing } = get();
        if (!online || syncing || queue.length === 0) return;

        set({ syncing: true, lastError: null });
        try {
          /* Replace with the real transport; the contract is “resolve = acked”. */
          await new Promise((resolve) => setTimeout(resolve, 260));
          set({ queue: [], syncing: false, lastSyncAt: new Date().toISOString() });
        } catch (error) {
          set({
            syncing: false,
            lastError: error instanceof Error ? error.message : 'Synchronisation impossible',
            queue: get().queue.map((m) => ({ ...m, attempts: m.attempts + 1 })),
          });
        }
      },

      clear() {
        set({ queue: [], lastError: null });
      },
    }),
    persisted<SyncState>('sync', {
      partialize: (state) => ({ queue: state.queue, lastSyncAt: state.lastSyncAt }),
    }),
  ),
);

export const usePendingMutationCount = () => useSyncStore((s) => s.queue.length);
