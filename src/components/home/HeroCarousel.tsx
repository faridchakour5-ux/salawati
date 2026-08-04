import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { PressableScale } from '@/components/ui/Pressable';
import { categoryById } from '@/data/catalog';
import { Promotion } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { duration, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

const AUTOPLAY_MS = 5200;

export interface HeroCarouselProps {
  promotions: Promotion[];
}

/**
 * Auto-advancing promotional banner.
 *
 * Autoplay pauses on touch and never resumes mid-drag, because a banner that
 * slides out from under a thumb is the fastest way to make an app feel cheap.
 */
export function HeroCarousel({ promotions }: HeroCarouselProps) {
  const { width, gutter } = useResponsive();
  const listRef = useRef<FlatList<Promotion>>(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);
  const cardWidth = width - gutter * 2;
  const slideWidth = cardWidth + spacing.md;

  useEffect(() => {
    if (promotions.length < 2) return;
    const timer = setInterval(() => {
      if (paused.current) return;
      setIndex((current) => {
        const next = (current + 1) % promotions.length;
        listRef.current?.scrollToOffset({ offset: next * slideWidth, animated: true });
        return next;
      });
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [promotions.length, slideWidth]);

  const onMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      setIndex(Math.round(event.nativeEvent.contentOffset.x / slideWidth));
      paused.current = false;
    },
    [slideWidth],
  );

  return (
    <View style={styles.root}>
      <FlatList
        ref={listRef}
        horizontal
        data={promotions}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={slideWidth}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: gutter, gap: spacing.md }}
        onScrollBeginDrag={() => {
          paused.current = true;
        }}
        onMomentumScrollEnd={onMomentumEnd}
        renderItem={({ item }) => <HeroSlide promotion={item} width={cardWidth} />}
      />

      {promotions.length > 1 && (
        <View style={[styles.dots, { paddingHorizontal: gutter }]}>
          {promotions.map((promotion, i) => (
            <Dot key={promotion.id} active={i === index} />
          ))}
        </View>
      )}
    </View>
  );
}

function Dot({ active }: { active: boolean }) {
  const theme = useTheme();
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, { duration: duration.base });
  }, [active, progress]);

  const style = useAnimatedStyle(() => ({
    width: 6 + progress.value * 16,
    opacity: 0.28 + progress.value * 0.72,
  }));

  return <Animated.View style={[styles.dot, { backgroundColor: theme.colors.primary }, style]} />;
}

function HeroSlide({ promotion, width }: { promotion: Promotion; width: number }) {
  const router = useRouter();
  const height = Math.round(width * 0.52);
  const category = promotion.categoryId ? categoryById(promotion.categoryId) : undefined;

  const target = category ? `/category/${category.slug}` : '/(shop)/categories';

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(promotion.endsAt).getTime() - Date.now()) / 86400_000),
  );

  return (
    <PressableScale
      onPress={() => router.push(target as never)}
      scaleTo={0.985}
      accessibilityLabel={`${promotion.title}. ${promotion.subtitle}`}
      style={{ width, height, borderRadius: radius.lg, overflow: 'hidden' }}
    >
      <LinearGradient
        colors={[promotion.accent, shade(promotion.accent, -0.42)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Oversized geometry bleeding off the edge — the retail poster device. */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Circle cx={width * 0.92} cy={height * 0.12} r={height * 0.52} fill="rgba(255,255,255,0.07)" />
        <Circle cx={width * 0.78} cy={height * 0.95} r={height * 0.36} fill="rgba(255,255,255,0.05)" />
        <Path d={`M 0 ${height} L ${width * 0.34} 0 L ${width * 0.46} 0 L ${width * 0.12} ${height} Z`} fill="rgba(255,255,255,0.05)" />
      </Svg>

      <View style={styles.slideBody}>
        <View style={styles.slideTag}>
          <Text variant="overline" uppercase weight="bold" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {promotion.kind === 'free-shipping'
              ? 'Livraison'
              : promotion.kind === 'bogo'
                ? 'Offre spéciale'
                : `Jusqu’à −${promotion.value} %`}
          </Text>
        </View>

        <View style={{ gap: 4 }}>
          <Text
            weight="extrabold"
            numberOfLines={2}
            style={[styles.slideTitle, { fontSize: Math.min(30, width * 0.082) }]}
          >
            {promotion.title}
          </Text>
          <Text variant="footnote" numberOfLines={2} style={styles.slideSubtitle}>
            {promotion.subtitle}
          </Text>
        </View>

        <View style={styles.slideFooter}>
          <View style={styles.cta}>
            <Text variant="footnote" weight="bold" uppercase style={{ color: promotion.accent }}>
              J’en profite
            </Text>
            <Ionicons name="arrow-forward" size={14} color={promotion.accent} />
          </View>
          {daysLeft > 0 && (
            <Text variant="caption" style={{ color: 'rgba(255,255,255,0.78)' }}>
              Plus que {daysLeft} j
            </Text>
          )}
        </View>
      </View>
    </PressableScale>
  );
}

function shade(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const channels = [num >> 16, (num >> 8) & 0xff, num & 0xff].map((c) => {
    const next = amount > 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.max(0, Math.min(255, Math.round(next)));
  });
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  slideBody: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'space-between',
  },
  slideTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.xs,
  },
  slideTitle: {
    color: '#FFFFFF',
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  slideSubtitle: {
    color: 'rgba(255,255,255,0.86)',
    maxWidth: '86%',
  },
  slideFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.lg,
    height: 34,
    borderRadius: radius.xs,
  },
});
