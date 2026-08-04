import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductCover } from '@/components/product/ProductCover';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { Rating } from '@/components/ui/Rating';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { brandById, categoryById } from '@/data/catalog';
import { Product, discountPercent, stockStateOf } from '@/domain/models';
import { useCartStore } from '@/store/cartStore';
import { useProducts } from '@/store/catalogStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatNumber } from '@/utils/format';

const COLUMN_WIDTH = 168;
const LABEL_WIDTH = 108;

interface Row {
  label: string;
  render: (product: Product) => React.ReactNode;
  /** Highlights the winning cell — only for rows where “best” is meaningful. */
  best?: (products: Product[]) => string | null;
}

/**
 * Side-by-side comparison.
 *
 * A horizontally scrolling matrix with a frozen label column: the only layout
 * that survives four products on a phone without truncating every value.
 */
export default function CompareScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { gutter } = useResponsive();

  const products = useProducts();
  const compare = useUserDataStore((s) => s.compare);
  const toggleCompare = useUserDataStore((s) => s.toggleCompare);
  const clearCompare = useUserDataStore((s) => s.clearCompare);
  const addToCart = useCartStore((s) => s.add);

  const items = useMemo(
    () => compare.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)),
    [compare, products],
  );

  const rows: Row[] = [
    {
      label: 'Prix',
      best: (list) => list.reduce((best, p) => (p.price < best.price ? p : best), list[0]).id,
      render: (product) => (
        <View style={{ gap: 2 }}>
          <Text variant="headline" weight="extrabold" color={product.compareAtPrice ? 'sale' : 'default'}>
            {formatMoney(product.price)}
          </Text>
          {product.compareAtPrice && (
            <Text variant="caption" color="muted" style={styles.strike}>
              {formatMoney(product.compareAtPrice)}
            </Text>
          )}
        </View>
      ),
    },
    {
      label: 'Réduction',
      render: (product) => {
        const discount = discountPercent(product);
        return discount ? <Badge label={`−${discount} %`} tone="sale" solid /> : <Text variant="callout" color="muted">—</Text>;
      },
    },
    {
      label: 'Note',
      best: (list) => list.reduce((best, p) => (p.rating > best.rating ? p : best), list[0]).id,
      render: (product) => <Rating value={product.rating} count={product.reviewCount} size={12} />,
    },
    {
      label: 'Disponibilité',
      render: (product) => {
        const state = stockStateOf(product);
        return (
          <Badge
            label={state === 'in-stock' ? 'En stock' : state === 'low-stock' ? `${product.stock} restants` : 'Rupture'}
            tone={state === 'in-stock' ? 'success' : state === 'low-stock' ? 'warning' : 'danger'}
          />
        );
      },
    },
    {
      label: 'Stock',
      best: (list) => list.reduce((best, p) => (p.stock > best.stock ? p : best), list[0]).id,
      render: (product) => <Text variant="callout" weight="semibold">{formatNumber(product.stock)}</Text>,
    },
    {
      label: 'Ventes',
      best: (list) => list.reduce((best, p) => (p.soldCount > best.soldCount ? p : best), list[0]).id,
      render: (product) => <Text variant="callout">{formatNumber(product.soldCount)}</Text>,
    },
    {
      label: 'Rayon',
      render: (product) => <Text variant="callout">{categoryById(product.categoryId)?.name ?? '—'}</Text>,
    },
    {
      label: 'Éditeur',
      render: (product) => <Text variant="callout" numberOfLines={2}>{brandById(product.brandId)?.name ?? '—'}</Text>,
    },
    {
      label: 'Pages',
      render: (product) => <Text variant="callout">{product.pageCount ? formatNumber(product.pageCount) : '—'}</Text>,
    },
    {
      label: 'Langue',
      render: (product) => (
        <Text variant="callout">
          {product.language ? { fr: 'Français', ar: 'Arabe', en: 'Anglais' }[product.language] : '—'}
        </Text>
      ),
    },
  ];

  if (items.length === 0) {
    return (
      <Screen>
        <ScreenHeader title="Comparateur" />
        <EmptyState
          icon="git-compare-outline"
          title="Rien à comparer"
          message="Ajoutez jusqu’à 4 produits au comparateur depuis leur fiche pour les mettre côte à côte."
          actionLabel="Parcourir la boutique"
          onAction={() => router.replace('/(shop)')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title="Comparateur"
        subtitle={`${items.length} produit(s)`}
        right={<Button label="Vider" size="sm" variant="ghost" onPress={clearCompare} />}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: gutter }}>
        <View>
          {/* Product headers */}
          <View style={styles.headerRow}>
            <View style={[styles.labelCell, { paddingLeft: gutter }]} />
            {items.map((product) => (
              <View key={product.id} style={styles.headerCell}>
                <PressableScale
                  onPress={() => router.push(`/product/${product.id}`)}
                  scaleTo={0.96}
                  accessibilityLabel={product.name}
                  style={{ alignItems: 'center', gap: spacing.sm }}
                >
                  <ProductCover product={product} width={82} height={108} compact cornerRadius={radius.xs} />
                  <Text variant="footnote" weight="semibold" numberOfLines={2} align="center">
                    {product.name}
                  </Text>
                </PressableScale>
                <PressableScale
                  onPress={() => toggleCompare(product.id)}
                  scaleTo={0.86}
                  accessibilityLabel={`Retirer ${product.name} du comparateur`}
                  style={[styles.removeButton, { backgroundColor: theme.colors.surfaceAlt }]}
                >
                  <Ionicons name="close" size={13} color={theme.colors.textSecondary} />
                </PressableScale>
              </View>
            ))}
          </View>

          {/* Matrix */}
          {rows.map((row, index) => {
            const bestId = row.best?.(items) ?? null;
            return (
              <View
                key={row.label}
                style={[
                  styles.row,
                  {
                    backgroundColor: index % 2 === 0 ? theme.colors.surfaceAlt : 'transparent',
                    borderTopColor: theme.colors.divider,
                  },
                ]}
              >
                <View style={[styles.labelCell, { paddingLeft: gutter }]}>
                  <Text variant="caption" weight="bold" color="secondary" uppercase>
                    {row.label}
                  </Text>
                </View>
                {items.map((product) => (
                  <View
                    key={product.id}
                    style={[
                      styles.cell,
                      bestId === product.id && {
                        backgroundColor: theme.colors.successSoft,
                        borderRadius: radius.xs,
                      },
                    ]}
                  >
                    {row.render(product)}
                  </View>
                ))}
              </View>
            );
          })}

          {/* Actions */}
          <View style={styles.actionRow}>
            <View style={[styles.labelCell, { paddingLeft: gutter }]} />
            {items.map((product) => (
              <View key={product.id} style={styles.cell}>
                <Button
                  label="Ajouter"
                  size="sm"
                  icon="bag-add-outline"
                  disabled={stockStateOf(product) === 'out-of-stock'}
                  onPress={() => {
                    addToCart(product);
                    toast.show({ title: 'Ajouté au panier', message: product.name, tone: 'success' });
                  }}
                />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    paddingVertical: spacing.lg,
    alignItems: 'flex-start',
  },
  headerCell: {
    width: COLUMN_WIDTH,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: -4,
    right: spacing.sm,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  labelCell: {
    width: LABEL_WIDTH,
    paddingRight: spacing.sm,
  },
  cell: {
    width: COLUMN_WIDTH,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
});
