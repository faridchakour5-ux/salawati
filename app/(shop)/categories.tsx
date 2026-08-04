import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen, Section } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, ROOT_CATEGORIES, childrenOf } from '@/data/catalog';
import { queryProducts } from '@/data/queries';
import { Category } from '@/domain/models';
import { useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

/**
 * Two-pane category browser.
 *
 * A rail of top-level rayons on the left, their sub-categories on the right —
 * the pattern every large retail app converges on because it keeps the whole
 * taxonomy one tap away without a single navigation push.
 */
export default function CategoriesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gutter, isTablet } = useResponsive();
  const products = useProducts();

  const [activeRoot, setActiveRoot] = useState(ROOT_CATEGORIES[0].id);
  const children = useMemo(() => childrenOf(activeRoot), [activeRoot]);
  const active = CATEGORIES.find((c) => c.id === activeRoot);

  const priceRange = useMemo(() => {
    const scoped = queryProducts(products, { categoryId: activeRoot });
    if (scoped.length === 0) return null;
    const prices = scoped.map((p) => p.price);
    return { min: Math.min(...prices), max: Math.max(...prices), count: scoped.length };
  }, [products, activeRoot]);

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <Text variant="display">Catégories</Text>
        <Text variant="callout" color="secondary">
          {pluralise(products.length, 'référence')} en rayon
        </Text>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <View style={styles.panes}>
          {/* Rayon rail */}
          <View style={[styles.rail, { borderRightColor: theme.colors.divider }]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.railContent}>
              {ROOT_CATEGORIES.map((root) => (
                <RootTab
                  key={root.id}
                  category={root}
                  active={root.id === activeRoot}
                  onPress={() => setActiveRoot(root.id)}
                />
              ))}
            </ScrollView>
          </View>

          {/* Sub-categories */}
          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.detail, { paddingBottom: layout.tabBar + spacing['4xl'] }]}
          >
            {active && (
              <PressableScale
                onPress={() => router.push(`/category/${active.slug}`)}
                scaleTo={0.98}
                accessibilityLabel={`Voir tout le rayon ${active.name}`}
                style={[
                  styles.banner,
                  { backgroundColor: active.accent, borderRadius: radius.md },
                ]}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Text variant="overline" uppercase style={{ color: 'rgba(255,255,255,0.78)' }}>
                    Rayon
                  </Text>
                  <Text variant="title3" style={{ color: '#FFFFFF' }}>
                    Tout {active.name.toLowerCase()}
                  </Text>
                  {priceRange && (
                    <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
                      {priceRange.count} produits · de {formatMoney(priceRange.min, { showDecimals: false })} à{' '}
                      {formatMoney(priceRange.max, { showDecimals: false })}
                    </Text>
                  )}
                </View>
                <Ionicons name="arrow-forward-circle" size={30} color="rgba(255,255,255,0.85)" />
              </PressableScale>
            )}

            <Section gutter={false} gap={spacing.md}>
              {children.map((child, index) => (
                <Animated.View
                  key={child.id}
                  entering={FadeInDown.delay(index * 45).duration(320)}
                  layout={LinearTransition.springify().damping(20)}
                >
                  <SubCategoryRow category={child} />
                </Animated.View>
              ))}
            </Section>

            {/* Cross-sell into promotions from the taxonomy itself. */}
            <PressableScale
              onPress={() => router.push('/(shop)/search?sale=1')}
              scaleTo={0.98}
              accessibilityLabel="Voir toutes les promotions"
              style={[
                styles.promoStrip,
                { backgroundColor: theme.colors.saleSoft, borderColor: theme.colors.sale },
              ]}
            >
              <Ionicons name="pricetag" size={18} color={theme.colors.sale} />
              <View style={{ flex: 1 }}>
                <Text variant="footnote" weight="bold" color="sale" uppercase>
                  Promotions en cours
                </Text>
                <Text variant="caption" color="secondary">
                  Jusqu’à −30 % sur une sélection
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.sale} />
            </PressableScale>
          </ScrollView>
        </View>
      </ContentWidth>
    </Screen>
  );
}

function RootTab({
  category,
  active,
  onPress,
}: {
  category: Category;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={category.name}
      style={[
        styles.railItem,
        {
          backgroundColor: active ? theme.colors.surface : 'transparent',
          borderColor: active ? theme.colors.border : 'transparent',
        },
      ]}
    >
      {active && <View style={[styles.railMarker, { backgroundColor: category.accent }]} />}
      <Ionicons
        name={category.icon as never}
        size={21}
        color={active ? category.accent : theme.colors.textMuted}
      />
      <Text
        variant="caption"
        weight={active ? 'bold' : 'medium'}
        color={active ? 'default' : 'muted'}
        align="center"
        numberOfLines={2}
      >
        {category.name}
      </Text>
    </PressableScale>
  );
}

function SubCategoryRow({ category }: { category: Category }) {
  const theme = useTheme();
  const router = useRouter();

  return (
    <PressableScale
      onPress={() => router.push(`/category/${category.slug}`)}
      scaleTo={0.98}
      accessibilityLabel={`${category.name}, ${category.productCount} produits`}
      style={[
        styles.subRow,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      <View style={[styles.subIcon, { backgroundColor: `${category.accent}1A` }]}>
        <Ionicons name={category.icon as never} size={19} color={category.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="subhead" weight="semibold">
          {category.name}
        </Text>
        <Text variant="caption" color="muted">
          {pluralise(category.productCount, 'produit')}
        </Text>
      </View>
      {category.productCount === 0 && <Badge label="Bientôt" tone="neutral" />}
      <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.lg,
    gap: 2,
  },
  panes: {
    flex: 1,
    flexDirection: 'row',
  },
  rail: {
    width: 92,
    borderRightWidth: StyleSheet.hairlineWidth * 2,
  },
  railContent: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
    paddingBottom: layout.tabBar + spacing['4xl'],
  },
  railItem: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    overflow: 'hidden',
  },
  railMarker: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  detail: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  subIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
