import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useCartCount } from '@/store/cartStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { duration, radius, spacing, spring } from '@/theme/tokens';

/**
 * Structural subset of the navigator's tab-bar props.
 *
 * Declared here rather than deep-imported from `expo-router/build/...`:
 * expo-router vendors React Navigation internally and that path is not part of
 * its public surface, so importing it would break on a patch release.
 */
export interface TabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  descriptors: Record<string, { options: { title?: string } }>;
  /** Route name → icon pair. Lets the shop and the back office share the bar. */
  icons?: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }>;
  /** Route name → badge count, merged over the shop defaults. */
  badges?: Record<string, number>;
  navigation: {
    emit: (event: {
      type: 'tabPress' | 'tabLongPress';
      target: string;
      canPreventDefault?: boolean;
      /* `defaultPrevented` is only present on cancellable events; the index
         signature keeps this structurally assignable from the navigator's
         richer EventArg without pulling in its types. */
    }) => { defaultPrevented?: boolean; [key: string]: unknown };
    navigate: (name: string) => void;
  };
}

const ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  index: { active: 'home', inactive: 'home-outline' },
  categories: { active: 'grid', inactive: 'grid-outline' },
  search: { active: 'search', inactive: 'search-outline' },
  favorites: { active: 'heart', inactive: 'heart-outline' },
  cart: { active: 'bag', inactive: 'bag-outline' },
  account: { active: 'person', inactive: 'person-outline' },
};

/**
 * Custom bottom navigation.
 *
 * The default tab bar cross-fades icons; this one runs a spring on the active
 * item (lift + scale) and slides a pill indicator, all on the UI thread. The
 * blur backing means long lists stay visible underneath instead of being cut
 * off by an opaque slab.
 */
export function TabBar({ state, descriptors, navigation, icons: iconOverrides, badges: badgeOverrides }: TabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const cartCount = useCartCount();
  const favoriteCount = useUserDataStore((s) => s.favorites.length);

  const iconMap = iconOverrides ?? ICONS;
  const badges: Record<string, number> = badgeOverrides ?? { cart: cartCount, favorites: favoriteCount };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.sm), borderTopColor: theme.colors.border },
      ]}
    >
      {Platform.OS === 'ios' && (
        <BlurView intensity={40} tint={theme.scheme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.tabBarBg }]} />

      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = (options.title ?? route.name) as string;
          const icons = iconMap[route.name] ?? { active: 'ellipse', inactive: 'ellipse-outline' };

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              if (Platform.OS !== 'web') void Haptics.selectionAsync();
              navigation.navigate(route.name);
            }
          };

          return (
            <TabItem
              key={route.key}
              label={label}
              icon={focused ? icons.active : icons.inactive}
              focused={focused}
              badge={badges[route.name] ?? 0}
              onPress={onPress}
              onLongPress={() =>
                navigation.emit({ type: 'tabLongPress', target: route.key })
              }
            />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({
  label,
  icon,
  focused,
  badge,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  focused: boolean;
  badge: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const theme = useTheme();
  const progress = useSharedValue(focused ? 1 : 0);
  const press = useSharedValue(0);

  useEffect(() => {
    progress.value = theme.reduceMotion
      ? focused
        ? 1
        : 0
      : withSpring(focused ? 1 : 0, spring.soft);
  }, [focused, progress, theme.reduceMotion]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -progress.value * 2 - press.value * 1.5 },
      { scale: 1 + progress.value * 0.08 - press.value * 0.08 },
    ],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: 0.4 + progress.value * 0.6 }],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: 0.62 + progress.value * 0.38,
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        press.value = withTiming(1, { duration: duration.instant });
      }}
      onPressOut={() => {
        press.value = withTiming(0, { duration: duration.fast });
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.item}
    >
      <Animated.View
        style={[
          styles.pill,
          { backgroundColor: theme.colors.primarySoft },
          pillStyle,
        ]}
      />

      <Animated.View style={iconStyle}>
        <Ionicons
          name={icon}
          size={21}
          color={focused ? theme.colors.primary : theme.colors.textMuted}
        />
        {badge > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.colors.sale, borderColor: theme.colors.bg }]}>
            <Text variant="caption" weight="bold" style={{ color: '#FFF', fontSize: 8.5 }}>
              {badge > 9 ? '9+' : badge}
            </Text>
          </View>
        )}
      </Animated.View>

      <Animated.View style={labelStyle}>
        <Text
          variant="caption"
          weight={focused ? 'bold' : 'medium'}
          numberOfLines={1}
          style={{ color: focused ? theme.colors.primary : theme.colors.textMuted, fontSize: 9.5 }}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    paddingTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  pill: {
    position: 'absolute',
    top: -2,
    width: 44,
    height: 30,
    borderRadius: radius.sm,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
