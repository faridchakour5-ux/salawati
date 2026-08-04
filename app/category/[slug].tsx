import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductCard } from '@/components/product/ProductCard';
import { Chip } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { categoryBySlug, childrenOf } from '@/data/catalog';
import { SortKey, queryProducts } from '@/data/queries';
import { useProducts } from '@/store/catalogStore';
import { layout, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'popular', label: 'Populaires' },
  { value: 'price-asc', label: 'Prix ↑' },
  { value: 'price-desc', label: 'Prix ↓' },
  { value: 'newest', label: 'Récents' },
];

/**
 * Category listing.
 *
 * Sub-categories become quick filters at the top rather than another
 * navigation level — one page, one scroll, no back-and-forth.
 */
export default function CategoryScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { gutter, productColumns, width } = useResponsive();
  const products = useProducts();

  const category = slug ? categoryBySlug(slug) : undefined;
  const subCategories = category ? childrenOf(category.id) : [];

  const [subFilter, setSubFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);

  const results = useMemo(
    () =>
      category
        ? queryProducts(products, {
            categoryId: subFilter ?? category.id,
            sort,
            inStockOnly,
            onSaleOnly,
          })
        : [],
    [products, category, subFilter, sort, inStockOnly, onSaleOnly],
  );

  const cardWidth = Math.floor(
    (Math.min(width, layout.maxContentWidth) - gutter * 2 - spacing.lg * (productColumns - 1)) / productColumns,
  );

  if (!category) {
    return (
      <Screen>
        <ScreenHeader title="Catégorie" />
        <EmptyState
          icon="albums-outline"
          title="Rayon introuvable"
          message="Ce rayon n’existe pas ou a été renommé."
          actionLabel="Voir toutes les catégories"
          onAction={() => router.replace('/(shop)/categories')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={category.name}
        subtitle={pluralise(results.length, 'produit')}
        right={
          <IconButton
            icon="search-outline"
            accessibilityLabel="Rechercher dans ce rayon"
            onPress={() => router.push(`/(shop)/search?category=${category.id}`)}
          />
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          key={productColumns}
          data={results}
          keyExtractor={(item) => item.id}
          numColumns={productColumns}
          columnWrapperStyle={productColumns > 1 ? { gap: spacing.lg } : undefined}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          ListHeaderComponent={
            <View style={styles.header}>
              {/* Hero strip */}
              <View style={[styles.banner, { backgroundColor: category.accent }]}>
                <Text variant="overline" uppercase style={{ color: 'rgba(255,255,255,0.75)' }}>
                  Rayon
                </Text>
                <Text variant="title1" style={{ color: '#FFFFFF' }}>
                  {category.name}
                </Text>
                {results.length > 0 && (
                  <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.85)' }}>
                    {pluralise(results.length, 'référence')} · à partir de{' '}
                    {formatMoney(Math.min(...results.map((p) => p.price)))}
                  </Text>
                )}
              </View>

              {subCategories.length > 0 && (
                <FlatList
                  horizontal
                  data={[{ id: null, name: 'Tout' }, ...subCategories]}
                  keyExtractor={(item) => item.id ?? 'all'}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: spacing.sm }}
                  renderItem={({ item }) => (
                    <Chip
                      label={item.name}
                      selected={subFilter === item.id}
                      onPress={() => setSubFilter(item.id)}
                    />
                  )}
                />
              )}

              <SegmentedControl<SortKey>
                options={SORTS}
                value={sort}
                onChange={setSort}
                size="sm"
              />

              <View style={styles.filterRow}>
                <Chip
                  label="En stock"
                  icon="checkmark-circle-outline"
                  selected={inStockOnly}
                  onPress={() => setInStockOnly((v) => !v)}
                />
                <Chip
                  label="En promo"
                  icon="pricetag-outline"
                  selected={onSaleOnly}
                  onPress={() => setOnSaleOnly((v) => !v)}
                />
              </View>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title="Rien à afficher"
              message="Aucun produit ne correspond à ces filtres dans ce rayon."
              actionLabel="Réinitialiser"
              onAction={() => {
                setSubFilter(null);
                setInStockOnly(false);
                setOnSaleOnly(false);
              }}
              compact
            />
          }
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(320)}
              layout={LinearTransition.springify().damping(20)}
            >
              <ProductCard product={item} width={cardWidth} />
            </Animated.View>
          )}
        />
      </ContentWidth>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['6xl'],
  },
  header: {
    gap: spacing.lg,
    marginBottom: spacing.xs,
  },
  banner: {
    padding: spacing.xl,
    borderRadius: 18,
    gap: 3,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
