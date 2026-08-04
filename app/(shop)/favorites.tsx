import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductRow } from '@/components/product/ProductRow';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { Product, stockStateOf } from '@/domain/models';
import { useCartStore } from '@/store/cartStore';
import { useProducts } from '@/store/catalogStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

type Tab = 'favorites' | 'wishlist' | 'compare';

/**
 * Saved items, in three flavours.
 *
 * “Favoris” is a bookmark, “liste de souhaits” is an intent to buy later, and
 * “comparaison” is a decision aid — collapsing them into one list is how apps
 * end up with a graveyard nobody revisits.
 */
export default function FavoritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter, productColumns, width } = useResponsive();

  const products = useProducts();
  const favorites = useUserDataStore((s) => s.favorites);
  const wishlist = useUserDataStore((s) => s.wishlist);
  const compare = useUserDataStore((s) => s.compare);
  const toggleCompare = useUserDataStore((s) => s.toggleCompare);
  const addToCart = useCartStore((s) => s.add);

  const [tab, setTab] = useState<Tab>('favorites');

  const resolve = (ids: string[]): Product[] =>
    ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));

  const lists = useMemo(
    () => ({
      favorites: resolve(favorites),
      wishlist: resolve(wishlist),
      compare: resolve(compare),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [favorites, wishlist, compare, products],
  );

  const items = lists[tab];
  const inStock = items.filter((p) => stockStateOf(p) !== 'out-of-stock');
  const total = inStock.reduce((sum, p) => sum + p.price, 0);

  const cardWidth = Math.floor(
    (Math.min(width, layout.maxContentWidth) - gutter * 2 - spacing.lg * (productColumns - 1)) / productColumns,
  );

  const addAll = () => {
    inStock.forEach((product) => addToCart(product));
    toast.show({
      title: `${inStock.length} article(s) ajouté(s)`,
      message: `Total ${formatMoney(total)}`,
      tone: 'success',
      icon: 'bag-check',
      action: { label: 'Panier', onPress: () => router.push('/(shop)/cart') },
    });
  };

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <Text variant="display">Mes envies</Text>
        <Text variant="callout" color="secondary">
          {pluralise(favorites.length, 'favori')} · {pluralise(wishlist.length, 'souhait')}
        </Text>

        <SegmentedControl<Tab>
          options={[
            { value: 'favorites', label: 'Favoris', badge: favorites.length },
            { value: 'wishlist', label: 'Souhaits', badge: wishlist.length },
            { value: 'compare', label: 'Comparer', badge: compare.length },
          ]}
          value={tab}
          onChange={setTab}
          style={{ marginTop: spacing.md }}
        />
      </View>

      <ContentWidth style={{ flex: 1 }}>
        {items.length === 0 ? (
          <EmptyState
            icon={tab === 'compare' ? 'git-compare-outline' : 'heart-outline'}
            title={
              tab === 'favorites'
                ? 'Aucun favori pour l’instant'
                : tab === 'wishlist'
                  ? 'Votre liste de souhaits est vide'
                  : 'Rien à comparer'
            }
            message={
              tab === 'compare'
                ? 'Ajoutez jusqu’à 4 produits pour comparer prix, stock et notes côte à côte.'
                : 'Touchez le cœur sur un produit pour le retrouver ici, même hors ligne.'
            }
            actionLabel="Parcourir la boutique"
            onAction={() => router.push('/(shop)')}
          />
        ) : tab === 'compare' ? (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.list,
              { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['6xl'] },
            ]}
            ItemSeparatorComponent={() => (
              <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: theme.colors.divider }} />
            )}
            ListFooterComponent={
              <Button
                label="Ouvrir le comparateur"
                icon="git-compare-outline"
                onPress={() => router.push('/compare')}
                fullWidth
                style={{ marginTop: spacing.xl }}
              />
            }
            renderItem={({ item, index }) => (
              <Animated.View
                entering={FadeInDown.delay(index * 45).duration(320)}
                layout={LinearTransition.springify().damping(20)}
              >
                <ProductRow
                  product={item}
                  trailing={
                    <Button
                      label="Retirer"
                      variant="ghost"
                      size="sm"
                      onPress={() => toggleCompare(item.id)}
                    />
                  }
                />
              </Animated.View>
            )}
          />
        ) : (
          <FlatList
            key={productColumns}
            data={items}
            keyExtractor={(item) => item.id}
            numColumns={productColumns}
            columnWrapperStyle={productColumns > 1 ? { gap: spacing.lg } : undefined}
            contentContainerStyle={[
              styles.grid,
              { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['6xl'] },
            ]}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View
                entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(320)}
                layout={LinearTransition.springify().damping(20)}
              >
                <ProductCard product={item} width={cardWidth} />
              </Animated.View>
            )}
          />
        )}
      </ContentWidth>

      {items.length > 0 && tab !== 'compare' && (
        <View
          style={[
            styles.bar,
            {
              backgroundColor: theme.colors.bgElevated,
              borderTopColor: theme.colors.border,
              paddingBottom: spacing.lg,
              paddingHorizontal: gutter,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="muted" uppercase>
              {pluralise(inStock.length, 'article disponible', 'articles disponibles')}
            </Text>
            <Text variant="title3" weight="extrabold">
              {formatMoney(total)}
            </Text>
          </View>
          <Button label="Tout ajouter" icon="bag-add-outline" onPress={addAll} disabled={inStock.length === 0} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.lg,
    gap: 2,
  },
  grid: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  list: {
    paddingTop: spacing.sm,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
});
