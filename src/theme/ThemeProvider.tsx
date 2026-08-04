import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import { buildTheme, ColorScheme, Theme } from './theme';

const STORAGE_KEY = '@salawati/theme-preference';

export type ThemePreference = ColorScheme | 'system';

interface ThemeContextValue {
  theme: Theme;
  /** What the user picked. `system` follows the OS. */
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
  /** Convenience toggle used by the header switch. */
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [reduceMotion, setReduceMotion] = useState(false);

  /* Restore the saved preference once, on mount. */
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === 'light' || stored === 'dark' || stored === 'system')) {
          setPreferenceState(stored);
        }
      })
      .catch(() => {
        /* A missing preference is not an error — fall back to `system`. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* Honour the OS "reduce motion" switch across every animated component. */
  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => !cancelled && setReduceMotion(enabled))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const resolvedScheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: buildTheme(resolvedScheme, reduceMotion),
      preference,
      setPreference,
      toggle: () => setPreference(resolvedScheme === 'dark' ? 'light' : 'dark'),
    }),
    [resolvedScheme, reduceMotion, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx.theme;
}

export function useThemePreference() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemePreference must be used inside <ThemeProvider>');
  const { preference, setPreference, toggle, theme } = ctx;
  return { preference, setPreference, toggle, scheme: theme.scheme };
}

/**
 * Builds a stylesheet from the current theme and memoises it per theme object.
 * Keeps screens free of inline style objects that reallocate on every render.
 */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [theme, factory]);
}
