import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { ProductCover } from '@/components/product/ProductCover';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { BRANDS, CATEGORIES, categoryById } from '@/data/catalog';
import { SortKey, queryProducts } from '@/data/queries';
import { Product, stockStateOf } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatNumber, pluralise } from '@/utils/format';

type Filter = 'all' | 'low' | 'out' | 'promo' | 'archived';

/**
 * Catalogue management.
 *
 * A dense operational table rather than a shopping grid: staff scan by SKU,
 * stock level and margin, so those are the columns that get the space.
 */
export default function AdminProductsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const products = useProducts();
  const upsertProduct = useCatalogStore((s) => s.upsertProduct);
  const archiveProduct = useCatalogStore((s) => s.archiveProduct);
  const user = useAuthStore((s) => s.user);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortKey>('popular');
  const [editing, setEditing] = useState<Product | null>(null);

  const results = useMemo(() => {
    const base = queryProducts(products, { query: query || undefined, sort });
    switch (filter) {
      case 'low':
        return base.filter((p) => stockStateOf(p) === 'low-stock');
      case 'out':
        return base.filter((p) => stockStateOf(p) === 'out-of-stock');
      case 'promo':
        return base.filter((p) => Boolean(p.compareAtPrice));
      case 'archived':
        return products.filter((p) => !p.active);
      default:
        return base;
    }
  }, [products, query, sort, filter]);

  const stats = {
    total: products.length,
    value: products.reduce((sum, p) => sum + p.costPrice * p.stock, 0),
    low: products.filter((p) => stockStateOf(p) === 'low-stock').length,
    out: products.filter((p) => stockStateOf(p) === 'out-of-stock').length,
  };

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text variant="display">Produits</Text>
            <Text variant="footnote" color="secondary">
              {pluralise(stats.total, 'référence')} · valeur stock{' '}
              {formatMoney(stats.value, { compact: true, showDecimals: false })}
            </Text>
          </View>
          <IconButton
            icon="barcode-outline"
            variant="filled"
            accessibilityLabel="Scanner un produit"
            onPress={() => router.push('/scanner')}
          />
          <IconButton
            icon="add"
            variant="filled"
            accessibilityLabel="Nouveau produit"
            onPress={() =>
              setEditing({
                ...products[0],
                id: `prd-new-${Date.now()}`,
                name: '',
                sku: `NEW-${Math.floor(Math.random() * 9000 + 1000)}`,
                stock: 0,
                price: 0,
                compareAtPrice: undefined,
                reviews: [],
                reviewCount: 0,
                soldCount: 0,
                createdAt: new Date().toISOString(),
              })
            }
          />
        </View>

        <View style={[styles.search, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Ionicons name="search" size={17} color={theme.colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Nom, SKU, ISBN…"
            placeholderTextColor={theme.colors.textMuted}
            accessibilityLabel="Rechercher un produit"
            style={[
              styles.searchInput,
              { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
            ]}
          />
          {query.length > 0 && (
            <PressableScale onPress={() => setQuery('')} scaleTo={0.85} accessibilityLabel="Effacer">
              <Ionicons name="close-circle" size={17} color={theme.colors.textMuted} />
            </PressableScale>
          )}
        </View>

        <FlatList
          horizontal
          data={
            [
              { key: 'all', label: 'Tous', count: stats.total },
              { key: 'low', label: 'Stock faible', count: stats.low },
              { key: 'out', label: 'Ruptures', count: stats.out },
              { key: 'promo', label: 'En promo', count: products.filter((p) => p.compareAtPrice).length },
              { key: 'archived', label: 'Archivés', count: products.filter((p) => !p.active).length },
            ] as { key: Filter; label: string; count: number }[]
          }
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
          renderItem={({ item }) => (
            <Chip
              label={item.label}
              count={item.count}
              selected={filter === item.key}
              onPress={() => setFilter(item.key)}
            />
          )}
        />
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={9}
          removeClippedSubviews={Platform.OS !== 'web'}
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title="Aucun produit"
              message="Aucune référence ne correspond à ce filtre."
              actionLabel="Réinitialiser"
              onAction={() => {
                setFilter('all');
                setQuery('');
              }}
              compact
            />
          }
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}
              layout={LinearTransition.springify().damping(20)}
            >
              <AdminProductRow product={item} onEdit={() => setEditing(item)} onArchive={() => {
                archiveProduct(item.id);
                toast.show({ title: 'Produit archivé', message: item.name, tone: 'warning' });
              }} />
            </Animated.View>
          )}
        />
      </ContentWidth>

      {/* Editor */}
      <Sheet
        visible={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.name ? 'Modifier le produit' : 'Nouveau produit'}
        subtitle={editing?.sku}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button label="Annuler" variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
            <Button
              label="Enregistrer"
              style={{ flex: 1.4 }}
              onPress={() => {
                if (!editing) return;
                upsertProduct({ ...editing, active: true });
                toast.show({
                  title: 'Produit enregistré',
                  message: `${editing.name} · synchronisé par ${user?.fullName ?? 'l’équipe'}`,
                  tone: 'success',
                });
                setEditing(null);
              }}
            />
          </View>
        }
      >
        {editing && (
          <>
            <Input
              label="Nom du produit"
              value={editing.name}
              onChangeText={(name) => setEditing({ ...editing, name })}
              placeholder="Titre de l’ouvrage ou de l’article"
              icon="pricetag-outline"
            />
            <Input
              label="Sous-titre"
              value={editing.subtitle ?? ''}
              onChangeText={(subtitle) => setEditing({ ...editing, subtitle })}
              placeholder="Édition, format, conditionnement"
            />
            <Input
              label="Auteur / fabricant"
              value={editing.author ?? ''}
              onChangeText={(author) => setEditing({ ...editing, author })}
            />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Input
                label="Prix (DH)"
                value={String(editing.price / 100)}
                onChangeText={(value) =>
                  setEditing({ ...editing, price: Math.round((Number(value.replace(',', '.')) || 0) * 100) })
                }
                keyboardType="decimal-pad"
                containerStyle={{ flex: 1 }}
              />
              <Input
                label="Prix barré"
                value={editing.compareAtPrice ? String(editing.compareAtPrice / 100) : ''}
                onChangeText={(value) =>
                  setEditing({
                    ...editing,
                    compareAtPrice: value ? Math.round((Number(value.replace(',', '.')) || 0) * 100) : undefined,
                  })
                }
                keyboardType="decimal-pad"
                containerStyle={{ flex: 1 }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Input
                label="Stock"
                value={String(editing.stock)}
                onChangeText={(value) => setEditing({ ...editing, stock: Number(value) || 0 })}
                keyboardType="number-pad"
                containerStyle={{ flex: 1 }}
              />
              <Input
                label="Seuil d’alerte"
                value={String(editing.lowStockThreshold)}
                onChangeText={(value) => setEditing({ ...editing, lowStockThreshold: Number(value) || 0 })}
                keyboardType="number-pad"
                containerStyle={{ flex: 1 }}
              />
            </View>
            <Input
              label="Code-barres / ISBN"
              value={editing.barcode}
              onChangeText={(barcode) => setEditing({ ...editing, barcode })}
              icon="barcode-outline"
              hint="Scannez le code pour remplir ce champ automatiquement."
            />
            <Input
              label="Emplacement"
              value={editing.shelf}
              onChangeText={(shelf) => setEditing({ ...editing, shelf })}
              icon="location-outline"
            />

            <View style={{ gap: spacing.md }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Rayon
              </Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.filter((c) => c.parentId).map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    selected={editing.categoryId === category.id}
                    onPress={() => setEditing({ ...editing, categoryId: category.id })}
                  />
                ))}
              </View>
            </View>

            <View style={{ gap: spacing.md }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Marque / éditeur
              </Text>
              <View style={styles.chipWrap}>
                {BRANDS.map((brand) => (
                  <Chip
                    key={brand.id}
                    label={brand.name}
                    selected={editing.brandId === brand.id}
                    onPress={() => setEditing({ ...editing, brandId: brand.id })}
                  />
                ))}
              </View>
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function AdminProductRow({
  product,
  onEdit,
  onArchive,
}: {
  product: Product;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const theme = useTheme();
  const state = stockStateOf(product);
  const category = categoryById(product.categoryId);
  const margin = product.price > 0 ? Math.round(((product.price - product.costPrice) / product.price) * 100) : 0;

  return (
    <PressableScale
      onPress={onEdit}
      onLongPress={onArchive}
      scaleTo={0.985}
      accessibilityLabel={`${product.name}, stock ${product.stock}`}
      accessibilityHint="Appui long pour archiver"
      style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <ProductCover product={product} width={46} height={60} compact cornerRadius={radius.xs} />

      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="subhead" weight="semibold" numberOfLines={1}>
          {product.name || 'Nouveau produit'}
        </Text>
        <Text variant="caption" color="muted" numberOfLines={1}>
          {product.sku} · {category?.name} · rayon {product.shelf}
        </Text>
        <View style={styles.metrics}>
          <Text variant="footnote" weight="bold">
            {formatMoney(product.price)}
          </Text>
          <Text variant="caption" color="muted">
            marge {margin} %
          </Text>
          {!product.active && <Badge label="Archivé" tone="neutral" />}
        </View>
      </View>

      <View style={styles.stockCell}>
        <Text
          variant="title3"
          weight="extrabold"
          color={state === 'out-of-stock' ? 'danger' : state === 'low-stock' ? 'warning' : 'default'}
        >
          {formatNumber(product.stock)}
        </Text>
        <Text variant="caption" color="muted" uppercase>
          en stock
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  list: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  metrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  stockCell: {
    alignItems: 'flex-end',
    minWidth: 54,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
