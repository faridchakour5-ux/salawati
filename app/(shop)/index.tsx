import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryTile } from '@/components/home/CategoryTile';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { AppHeader, useHeaderScroll } from '@/components/layout/AppHeader';
import { ContentWidth, Screen, Section } from '@/components/layout/Screen';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductRail } from '@/components/product/ProductRail';
import { Badge } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/Pressable';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { BRANDS, CATEGORIES } from '@/data/catalog';
import {
  bestSellers,
  newArrivals,
  onSale,
  popularProducts,
  recommendedFor,
} from '@/data/queries';
import { PROMOTIONS, PRIMARY_STORE } from '@/data/seed';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

const QUICK_ACTIONS = [
  { icon: 'barcode-outline', label: 'Scanner', hint: 'ISBN', href: '/scanner' },
  { icon: 'storefront-outline', label: 'Retrait', hint: 'En 1 h', href: '/(shop)/categories' },
  { icon: 'chatbubbles-outline', label: 'Support', hint: '< 1 h', href: '/chat' },
  { icon: 'gift-outline', label: 'Fidélité', hint: 'Mes points', href: '/loyalty' },
] as const;

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gutter, categoryColumns, productColumns, width, isTablet } = useResponsive();
  const { scrollY, onScroll } = useHeaderScroll();

  const products = useProducts();
  const refreshing = useCatalogStore((s) => s.refreshing);
  const refresh = useCatalogStore((s) => s.refresh);
  const recentlyViewed = useUserDataStore((s) => s.recentlyViewed);
  const favorites = useUserDataStore((s) => s.favorites);

  /* First paint shows skeletons even though the data is local: it sets the
     expectation for the real network-backed build and avoids a content jump. */
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 620);
    return () => clearTimeout(timer);
  }, []);

  const rails = useMemo(
    () => ({
      popular: popularProducts(products),
      fresh: newArrivals(products),
      best: bestSellers(products),
      deals: onSale(products),
      recommended: recommendedFor(products, { recentlyViewed, favorites }),
      recent: recentlyViewed
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    }),
    [products, recentlyViewed, favorites],
  );

  const dealColumns = productColumns;
  const dealCardWidth = Math.floor(
    (Math.min(width, layout.maxContentWidth) - gutter * 2 - spacing.lg * (dealColumns - 1)) / dealColumns,
  );

  return (
    <Screen>
      <AppHeader scrollY={scrollY} />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + layout.headerExpanded + spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
            progressViewOffset={insets.top + layout.headerExpanded}
          />
        }
      >
        <ContentWidth>
          <Animated.View entering={FadeIn.duration(400)}>
            <HeroCarousel promotions={PROMOTIONS.filter((p) => p.active)} />
          </Animated.View>

          {/* Quick actions — the four things people open the app to do. */}
          <Section style={styles.block} gap={spacing.md}>
            <View style={styles.quickRow}>
              {QUICK_ACTIONS.map((action, index) => (
                <Animated.View
                  key={action.label}
                  entering={FadeInDown.delay(index * 60).duration(360).springify().damping(19)}
                  style={{ flex: 1 }}
                >
                  <PressableScale
                    onPress={() => router.push(action.href as never)}
                    scaleTo={0.94}
                    accessibilityLabel={`${action.label} — ${action.hint}`}
                    style={[
                      styles.quickCard,
                      { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                    ]}
                  >
                    <View style={[styles.quickIcon, { backgroundColor: theme.colors.primarySoft }]}>
                      <Ionicons name={action.icon} size={18} color={theme.colors.primary} />
                    </View>
                    <Text variant="caption" weight="bold" numberOfLines={1} align="center">
                      {action.label}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1} align="center" style={{ fontSize: 9.5 }}>
                      {action.hint}
                    </Text>
                  </PressableScale>
                </Animated.View>
              ))}
            </View>
          </Section>

          {/* Categories */}
          <Section style={styles.block}>
            <SectionHeader
              title="Catégories"
              eyebrow="Rayon par rayon"
              actionLabel="Tout voir"
              onAction={() => router.push('/(shop)/categories')}
              style={{ paddingHorizontal: 0 }}
            />
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((category, index) => (
                <Animated.View
                  key={category.id}
                  entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(340)}
                >
                  <CategoryTile
                    category={category}
                    size={Math.floor(
                      (Math.min(width, layout.maxContentWidth) - gutter * 2 - spacing.md * (categoryColumns - 1)) /
                        categoryColumns,
                    )}
                  />
                </Animated.View>
              ))}
            </View>
          </Section>

          <ProductRail
            title="Produits populaires"
            eyebrow="Les préférés du quartier"
            products={rails.popular}
            loading={booting}
            onSeeAll={() => router.push('/(shop)/search?tag=populaire')}
          />

          <ProductRail
            title="Nouveautés"
            eyebrow="Tout juste arrivés"
            products={rails.fresh}
            loading={booting}
            onSeeAll={() => router.push('/(shop)/search?tag=nouveaute')}
          />

          {/* Promotions — the loud block. */}
          <Section style={styles.block}>
            <SectionHeader
              title="Promotions"
              eyebrow="Offres du moment"
              subtitle="Prix barrés jusqu’à épuisement du stock"
              actionLabel="Tout voir"
              onAction={() => router.push('/(shop)/search?sale=1')}
              style={{ paddingHorizontal: 0 }}
            />
            <View style={styles.dealGrid}>
              {booting
                ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} width={dealCardWidth} />)
                : rails.deals
                    .slice(0, isTablet ? 6 : 4)
                    .map((product, index) => (
                      <Animated.View
                        key={product.id}
                        entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(360)}
                      >
                        <ProductCard product={product} width={dealCardWidth} />
                      </Animated.View>
                    ))}
            </View>
          </Section>

          <ProductRail
            title="Meilleures ventes"
            eyebrow="Top du magasin"
            products={rails.best}
            loading={booting}
            onSeeAll={() => router.push('/(shop)/search?tag=meilleure-vente')}
          />

          {/* Brands */}
          <Section style={styles.block}>
            <SectionHeader title="Marques & éditeurs" eyebrow="Nos partenaires" style={{ paddingHorizontal: 0 }} />
            <View style={styles.brandGrid}>
              {BRANDS.map((brand) => (
                <PressableScale
                  key={brand.id}
                  onPress={() => router.push(`/(shop)/search?brand=${brand.id}`)}
                  scaleTo={0.95}
                  accessibilityLabel={`Marque ${brand.name}`}
                  style={[
                    styles.brandChip,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <View style={[styles.brandDot, { backgroundColor: brand.accent }]} />
                  <Text variant="footnote" weight="semibold" numberOfLines={1}>
                    {brand.name}
                  </Text>
                  <Text variant="caption" color="muted">
                    {brand.productCount}
                  </Text>
                </PressableScale>
              ))}
            </View>
          </Section>

          <ProductRail
            title="Recommandés pour vous"
            eyebrow="D’après vos consultations"
            products={rails.recommended}
            loading={booting}
          />

          {rails.recent.length > 0 && (
            <ProductRail
              title="Vus récemment"
              eyebrow="Reprendre où vous en étiez"
              products={rails.recent}
              compact
            />
          )}

          {/* Store card */}
          <Section style={styles.block}>
            <View
              style={[
                styles.storeCard,
                { backgroundColor: theme.colors.primary, borderRadius: radius.lg },
              ]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Badge label="Magasin principal" tone="neutral" solid />
                <Text variant="title3" style={{ color: theme.colors.onPrimary, marginTop: 6 }}>
                  {PRIMARY_STORE.name}
                </Text>
                <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.82)' }}>
                  {PRIMARY_STORE.address} · {PRIMARY_STORE.city}
                </Text>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
                  {PRIMARY_STORE.openingHours}
                </Text>
              </View>
              <Ionicons name="storefront" size={40} color="rgba(255,255,255,0.24)" />
            </View>
          </Section>

          <View style={styles.footer}>
            <Text variant="caption" color="muted" align="center">
              Salawati · Librairie & papeterie depuis 1998
            </Text>
            <Text variant="caption" color="muted" align="center">
              Paiement sécurisé · Retrait en magasin · Livraison partout au Maroc
            </Text>
          </View>
        </ContentWidth>
      </Animated.ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing['6xl'],
    gap: spacing['3xl'],
  },
  block: {
    gap: spacing.lg,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickCard: {
    alignItems: 'center',
    gap: 5,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    rowGap: spacing.lg,
  },
  dealGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  brandGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    gap: 4,
    marginTop: spacing.lg,
  },
});
