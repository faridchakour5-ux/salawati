import { Ionicons } from '@expo/vector-icons';
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOutUp, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export type ToastTone = 'default' | 'success' | 'warning' | 'danger' | 'info';

export interface ToastOptions {
  title: string;
  message?: string;
  tone?: ToastTone;
  icon?: keyof typeof Ionicons.glyphMap;
  duration?: number;
  action?: { label: string; onPress: () => void };
}

interface ToastEntry extends ToastOptions {
  id: number;
}

const ToastContext = createContext<{ show: (options: ToastOptions) => void } | null>(null);

const TONE_ICON: Record<ToastTone, keyof typeof Ionicons.glyphMap> = {
  default: 'information-circle',
  success: 'checkmark-circle',
  warning: 'alert-circle',
  danger: 'close-circle',
  info: 'information-circle',
};

/**
 * Lightweight toast host.
 *
 * Toasts drop from the top rather than the bottom: the bottom edge belongs to
 * the tab bar and the cart CTA, and covering either of those mid-flow is the
 * single most common way retail apps lose a conversion.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const counter = useRef(0);
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (options: ToastOptions) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-2), { ...options, id }]);
      setTimeout(() => dismiss(id), options.duration ?? 2600);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  const toneColor = (tone: ToastTone) =>
    ({
      default: theme.colors.text,
      success: theme.colors.success,
      warning: theme.colors.warning,
      danger: theme.colors.danger,
      info: theme.colors.info,
    })[tone];

  return (
    <ToastContext.Provider value={value}>
      {children}

      <View pointerEvents="box-none" style={[styles.host, { top: insets.top + spacing.sm }]}>
        {toasts.map((toast) => {
          const tone = toast.tone ?? 'default';
          return (
            <Animated.View
              key={toast.id}
              entering={SlideInUp.springify().damping(19).mass(0.9)}
              exiting={FadeOutUp.duration(180)}
              style={[
                styles.toast,
                theme.elevation[3],
                { backgroundColor: theme.colors.bgElevated, borderColor: theme.colors.border },
              ]}
            >
              <Ionicons name={toast.icon ?? TONE_ICON[tone]} size={20} color={toneColor(tone)} />
              <View style={styles.body}>
                <Text variant="subhead" weight="semibold" numberOfLines={1}>
                  {toast.title}
                </Text>
                {toast.message && (
                  <Text variant="caption" color="secondary" numberOfLines={2}>
                    {toast.message}
                  </Text>
                )}
              </View>
              {toast.action && (
                <PressableScale
                  onPress={() => {
                    toast.action?.onPress();
                    dismiss(toast.id);
                  }}
                  style={styles.action}
                  accessibilityLabel={toast.action.label}
                >
                  <Text variant="footnote" weight="bold" color="primary" uppercase>
                    {toast.action.label}
                  </Text>
                </PressableScale>
              )}
            </Animated.View>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.sm,
    zIndex: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  body: {
    flex: 1,
    gap: 1,
  },
  action: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
