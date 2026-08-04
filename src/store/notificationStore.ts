import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { CHAT_HISTORY, NOTIFICATIONS } from '@/data/seed';
import { AppNotification, ChatMessage, NotificationKind } from '@/domain/models';

import { persisted } from './persist';
import { useSyncStore } from './syncStore';

export interface NotificationState {
  notifications: AppNotification[];
  messages: ChatMessage[];

  push: (input: { kind: NotificationKind; title: string; body: string; href?: string }) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  sendMessage: (body: string) => void;
}

/** Canned replies keep the support thread feeling alive in the demo. */
const AUTO_REPLIES = [
  'Merci pour votre message ! Un conseiller vous répond dans quelques instants.',
  'Nous vérifions la disponibilité en rayon et revenons vers vous tout de suite.',
  'Bien reçu 👍 Souhaitez-vous une réservation au comptoir ou une livraison ?',
];

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: NOTIFICATIONS,
      messages: CHAT_HISTORY,

      push({ kind, title, body, href }) {
        set({
          notifications: [
            {
              id: `ntf-${Date.now()}`,
              kind,
              title,
              body,
              href,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...get().notifications,
          ],
        });
      },

      markRead(id) {
        set({
          notifications: get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        });
      },

      markAllRead() {
        set({ notifications: get().notifications.map((n) => ({ ...n, read: true })) });
      },

      remove(id) {
        set({ notifications: get().notifications.filter((n) => n.id !== id) });
      },

      sendMessage(body) {
        const trimmed = body.trim();
        if (!trimmed) return;
        const id = `msg-${Date.now()}`;
        const offline = !useSyncStore.getState().online;

        set({
          messages: [
            ...get().messages,
            { id, from: 'customer', body: trimmed, at: new Date().toISOString(), pending: offline },
          ],
        });

        useSyncStore.getState().enqueue({
          kind: 'chat.message',
          label: 'Message au support',
          payload: { id, body: trimmed },
        });

        if (offline) return;

        /* Simulated agent reply. A real build would open a socket instead. */
        const reply = AUTO_REPLIES[get().messages.length % AUTO_REPLIES.length];
        setTimeout(() => {
          set({
            messages: [
              ...get().messages.map((m) => (m.id === id ? { ...m, pending: false } : m)),
              { id: `msg-${Date.now()}`, from: 'store', body: reply, at: new Date().toISOString() },
            ],
          });
        }, 1400);
      },
    }),
    persisted<NotificationState>('notifications'),
  ),
);

export const useUnreadCount = () =>
  useNotificationStore((s) => s.notifications.filter((n) => !n.read).length);
