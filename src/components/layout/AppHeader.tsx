import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useCartCount } from '@/store/cartStore';
import { useUnreadCount } from '@/store/notificationStore';
import { useCurrentUser } from '@/store/authStore';
import { useSyncStore } from '@/store/syncStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

import { Logo } from './Logo';

/** Scroll distance over which the header finishes collapsing. */
const COLLAPSE_RANGE = 86;

/**
 * Drives the collapsing header.
 *
 * The handler runs on the UI thread, so the header keeps tracking the finger
 * even while the list below is doing real work — the single biggest difference
 * between a header that feels native and one that stutters.
 */
export function useHeaderScroll() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });
  return { scrollY, onScroll };
}

export interface AppHeaderProps {
  scrollY: SharedValue<number>;
  /** Shown next to the logo when the header is expanded. */
  greeting?: string;
  showSearch?: boolean;
  onSearchPress?: () => void;
}

/**
 * The shop header.
 *
 * Expanded it shows the wordmark, the account greeting and a full-width search
 * field. As the page scrolls it compresses: the greeting fades, the search bar
 * shrinks into the top row, and a hairline plus blur appear so content passing
 * underneath stays legible.
 */
export function AppHeader({ scrollY, greeting, showSearch = true, onSearchPress }: AppHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { gutter } = useResponsive();

  const cartCount = useCartCount();
  const unread = useUnreadCount();
  const user = useCurrentUser();
  const online = useSyncStore((s) => s.online);
  const queued = useSyncStore((s) => s.queue.length);

  const expandedHeight = showSearch ? layout.headerExpanded : layout.headerCollapsed;

  const containerStyle = useAnimatedStyle(() => ({
    height:
      insets.top +
      interpolate(
        scrollY.value,
        [0, COLLAPSE_RANGE],
        [expandedHeight, layout.headerCollapsed],
        Extrapolation.CLAMP,
      ),
  }));

  const borderStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [10, COLLAPSE_RANGE], [0, 1], Extrapolation.CLAMP),
  }));

  const greetingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, COLLAPSE_RANGE * 0.5], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, COLLAPSE_RANGE], [0, -6], Extrapolation.CLAMP) },
    ],
  }));

  const searchStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, COLLAPSE_RANGE * 0.72], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, COLLAPSE_RANGE], [0, -14], Extrapolation.CLAMP) },
      { scaleY: interpolate(scrollY.value, [0, COLLAPSE_RANGE], [1, 0.7], Extrapolation.CLAMP) },
    ],
  }));

  /* The compact search affordance only exists once the full bar is gone. */
  const compactSearchStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [COLLAPSE_RANGE * 0.6, COLLAPSE_RANGE], [0, 1], Extrapolation.CLAMP),
    pointerEvents: scrollY.value > COLLAPSE_RANGE * 0.8 ? 'auto' : 'none',
  }));

  return (
    <Animated.View style={[styles.container, { paddingTop: insets.top }, containerStyle]}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={38}
          tint={theme.scheme === 'dark' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.headerBg }]} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.headerBg }]} />

      <Animated.View
        style={[
          styles.hairline,
          { backgroundColor: theme.colors.border },
          borderStyle,
        ]}
      />

      <View style={[styles.topRow, { paddingHorizontal: gutter }]}>
        <View style={styles.brand}>
          <Logo size={30} />
          <View>
            <Text variant="headline" weight="extrabold" style={styles.wordmark}>
              SALAWATI
            </Text>
            <Animated.View style={greetingStyle}>
              <Text variant="caption" color="muted" numberOfLines={1}>
                {greeting ?? (user ? `Bonjour, ${user.fullName.split(' ')[0]}` : 'Librairie & papeterie')}
              </Text>
            </Animated.View>
          </View>
        </View>

        <View style={styles.actions}>
          {showSearch && (
            <Animated.View style={compactSearchStyle}>
              <IconButton
                icon="search-outline"
                accessibilityLabel="Rechercher"
                onPress={onSearchPress ?? (() => router.push('/(shop)/search'))}
              />
            </Animated.View>
          )}
          <IconButton
            icon="notifications-outline"
            accessibilityLabel={`Notifications${unread ? `, ${unread} non lues` : ''}`}
            badge={unread}
            onPress={() => router.push('/notifications')}
          />
          <IconButton
            icon="bag-outline"
            accessibilityLabel={`Panier, ${cartCount} article(s)`}
            badge={cartCount}
            onPress={() => router.push('/(shop)/cart')}
          />
          <Pressable
            onPress={() => router.push('/(shop)/account')}
            accessibilityRole="button"
            accessibilityLabel="Mon compte"
            hitSlop={6}
          >
            <View
              style={[
                styles.avatar,
                { backgroundColor: theme.colors.primary, borderColor: theme.colors.bg },
              ]}
            >
              {user ? (
                <Text variant="caption" weight="bold" style={{ color: theme.colors.onPrimary }}>
                  {user.fullName.charAt(0).toUpperCase()}
                </Text>
              ) : (
                <Ionicons name="person" size={15} color={theme.colors.onPrimary} />
              )}
            </View>
          </Pressable>
        </View>
      </View>

      {showSearch && (
        <Animated.View style={[styles.searchWrap, { paddingHorizontal: gutter }, searchStyle]}>
          <Pressable
            onPress={onSearchPress ?? (() => router.push('/(shop)/search'))}
            accessibilityRole="search"
            accessibilityLabel="Rechercher un livre, un auteur, une fourniture"
            style={[
              styles.searchBar,
              { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border },
            ]}
          >
            <Ionicons name="search" size={17} color={theme.colors.textMuted} />
            <Text variant="callout" color="muted" numberOfLines={1} style={{ flex: 1 }}>
              Rechercher un livre, un auteur…
            </Text>
            <View style={[styles.scanChip, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="barcode-outline" size={15} color={theme.colors.primary} />
            </View>
          </Pressable>
        </Animated.View>
      )}

      {(!online || queued > 0) && (
        <View style={[styles.offlineStrip, { backgroundColor: online ? theme.colors.infoSoft : theme.colors.warningSoft }]}>
          <Ionicons
            name={online ? 'sync' : 'cloud-offline-outline'}
            size={12}
            color={online ? theme.colors.info : theme.colors.warning}
          />
          <Text variant="caption" weight="semibold" style={{ color: online ? theme.colors.info : theme.colors.warning }}>
            {online
              ? `Synchronisation de ${queued} modification(s)…`
              : `Mode hors ligne · ${queued} en attente`}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    overflow: 'hidden',
  },
  hairline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth * 2,
  },
  topRow: {
    height: layout.headerCollapsed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  wordmark: {
    letterSpacing: 1.6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginLeft: spacing.xs,
  },
  searchWrap: {
    paddingBottom: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 42,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  scanChip: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
});

export { COLLAPSE_RANGE };
