import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEMO_ACCOUNTS, STORES } from '@/data/seed';
import { Permission, Role, User } from '@/domain/models';
import { can } from '@/domain/permissions';

import { persisted } from './persist';

export interface AuthState {
  user: User | null;
  /** Store the signed-in employee is currently operating from. */
  activeStoreId: string;
  /** Set while the auth call is in flight — drives the button spinner. */
  pending: boolean;
  error: string | null;
  /** True once the persisted state has been read back from disk. */
  hydrated: boolean;

  signIn: (email: string, password: string) => Promise<boolean>;
  signInAs: (role: Role) => void;
  register: (input: { fullName: string; email: string; password: string }) => Promise<boolean>;
  signOut: () => void;
  setActiveStore: (storeId: string) => void;
  updateProfile: (patch: Partial<Pick<User, 'fullName' | 'phone' | 'email'>>) => void;
  addLoyaltyPoints: (points: number) => void;
}

/** Demo credentials: any of the seeded emails with the password `salawati`. */
const DEMO_PASSWORD = 'salawati';

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      activeStoreId: STORES[0].id,
      pending: false,
      error: null,
      hydrated: false,

      async signIn(email, password) {
        set({ pending: true, error: null });
        await delay(420); // Simulates the round-trip; keeps the spinner honest.

        const account = DEMO_ACCOUNTS.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
        );

        if (!account || password !== DEMO_PASSWORD) {
          set({ pending: false, error: 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.' });
          return false;
        }

        set({
          user: account,
          activeStoreId: account.storeId ?? STORES[0].id,
          pending: false,
          error: null,
        });
        return true;
      },

      signInAs(role) {
        const account = DEMO_ACCOUNTS.find((u) => u.role === role);
        if (account) {
          set({ user: account, activeStoreId: account.storeId ?? STORES[0].id, error: null });
        }
      },

      async register({ fullName, email }) {
        set({ pending: true, error: null });
        await delay(520);
        set({
          pending: false,
          user: {
            id: `usr-${Date.now()}`,
            fullName,
            email,
            role: 'customer',
            avatarSeed: fullName,
            createdAt: new Date().toISOString(),
            loyaltyPoints: 100, // Welcome bonus.
            loyaltyTier: 'bronze',
            addresses: [],
            active: true,
          },
        });
        return true;
      },

      signOut() {
        set({ user: null, error: null });
      },

      setActiveStore(storeId) {
        set({ activeStoreId: storeId });
      },

      updateProfile(patch) {
        const user = get().user;
        if (!user) return;
        set({ user: { ...user, ...patch } });
      },

      addLoyaltyPoints(points) {
        const user = get().user;
        if (!user) return;
        const total = user.loyaltyPoints + points;
        set({
          user: {
            ...user,
            loyaltyPoints: total,
            loyaltyTier:
              total > 5000 ? 'platinum' : total > 2500 ? 'gold' : total > 800 ? 'silver' : 'bronze',
          },
        });
      },
    }),
    persisted<AuthState>('auth', {
      partialize: (state) => ({ user: state.user, activeStoreId: state.activeStoreId }),
      onRehydrateStorage: () => (state) => {
        state?.hydrated !== undefined && useAuthStore.setState({ hydrated: true });
      },
    }),
  ),
);

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export const useCurrentUser = () => useAuthStore((s) => s.user);
export const useRole = (): Role | undefined => useAuthStore((s) => s.user?.role);

export function usePermission(permission: Permission): boolean {
  return useAuthStore((s) => can(s.user?.role, permission));
}
