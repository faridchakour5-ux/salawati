import AsyncStorage from '@react-native-async-storage/async-storage';
import { PersistOptions, createJSONStorage } from 'zustand/middleware';

/**
 * Shared persistence config for every store.
 *
 * AsyncStorage is the offline substrate: the app boots from disk, so a cold
 * start with no network still shows the catalogue, the cart and the queued
 * mutations exactly as the user left them.
 */
export function persisted<T>(
  name: string,
  options: Omit<PersistOptions<T, Partial<T>>, 'name' | 'storage'> = {},
): PersistOptions<T, Partial<T>> {
  return {
    name: `@salawati/${name}`,
    storage: createJSONStorage(() => AsyncStorage),
    version: 1,
    ...options,
  };
}
