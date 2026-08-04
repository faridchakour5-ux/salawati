import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius as radiusTokens, spacing } from '@/theme/tokens';

export interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  radius?: keyof typeof radiusTokens;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shimmering placeholder.
 *
 * One shared 1200 ms loop drives a translated gradient rather than an opacity
 * pulse — the sweep reads as “content arriving”, a pulse reads as “broken”.
 */
export function Skeleton({ width = '100%', height = 14, radius = 'xs', style }: SkeletonProps) {
  const theme = useTheme();
  const shift = useSharedValue(-1);

  useEffect(() => {
    if (theme.reduceMotion) return;
    shift.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
  }, [shift, theme.reduceMotion]);

  const sweep = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.value * 260 }],
  }));

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radiusTokens[radius],
          backgroundColor: theme.colors.skeleton,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
        <LinearGradient
          colors={['transparent', theme.colors.skeletonHighlight, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/** Matches the silhouette of `ProductCard` so the swap is imperceptible. */
export function ProductCardSkeleton({ width }: { width: number }) {
  return (
    <View style={{ width, gap: spacing.md }}>
      <Skeleton width="100%" height={width * 1.32} radius="md" />
      <Skeleton width="82%" height={13} />
      <Skeleton width="55%" height={13} />
      <Skeleton width="40%" height={17} radius="xs" />
    </View>
  );
}

export function ListRowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton width={64} height={84} radius="sm" />
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Skeleton width="70%" height={14} />
        <Skeleton width="45%" height={12} />
        <Skeleton width="30%" height={16} />
      </View>
    </View>
  );
}

export function StatTileSkeleton() {
  return (
    <View style={{ flex: 1, gap: spacing.sm }}>
      <Skeleton width={34} height={34} radius="sm" />
      <Skeleton width="70%" height={12} />
      <Skeleton width="50%" height={22} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
  },
});
