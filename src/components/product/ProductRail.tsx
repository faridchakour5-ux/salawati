import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { SectionHeader } from '@/components/ui/SectionHeader';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { Product } from '@/domain/models';
import { useResponsive } from '@/theme/useResponsive';
import { spacing } from '@/theme/tokens';

import { ProductCard } from './ProductCard';

export interface ProductRailProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  products: Product[];
  onSeeAll?: () => void;
  loading?: boolean;
  /** Narrower cards for secondary rails such as “vus récemment”. */
  compact?: boolean;
}

/**
 * Horizontally scrolling shelf.
 *
 * Card width is derived from the viewport so a sliver of the next card always
 * peeks in — the cheapest possible affordance that the row scrolls, and the
 * reason we never need an arrow control.
 */
export function ProductRail({
  title,
  eyebrow,
  subtitle,
  products,
  onSeeAll,
  loading = false,
  compact = false,
}: ProductRailProps) {
  const { width, gutter, isTablet } = useResponsive();
  const visibleCards = compact ? (isTablet ? 4.4 : 2.6) : isTablet ? 3.4 : 2.25;
  const cardWidth = Math.floor((width - gutter * 2 - spacing.lg * (visibleCards - 1)) / visibleCards);

  if (!loading && products.length === 0) return null;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        eyebrow={eyebrow}
        subtitle={subtitle}
        actionLabel={onSeeAll ? 'Tout voir' : undefined}
        onAction={onSeeAll}
        style={{ paddingHorizontal: gutter }}
      />

      {loading ? (
        <View style={[styles.skeletonRow, { paddingHorizontal: gutter }]}>
          {[0, 1, 2].map((i) => (
            <ProductCardSkeleton key={i} width={cardWidth} />
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          data={products}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: spacing.lg }}
          /* Windowing keeps long rails at 60 fps on low-end Androids. */
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          windowSize={5}
          removeClippedSubviews
          decelerationRate="fast"
          snapToInterval={cardWidth + spacing.lg}
          snapToAlignment="start"
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInRight.delay(Math.min(index, 6) * 55).duration(340)}>
              <ProductCard product={item} width={cardWidth} minimal={compact} />
            </Animated.View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.lg,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
});
