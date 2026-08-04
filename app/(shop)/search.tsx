import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { BRANDS, CATEGORIES } from '@/data/catalog';
import { CatalogFilters, SortKey, queryProducts, suggestionsFor } from '@/data/queries';
import { ProductTag } from '@/domain/models';
import { useProducts } from '@/store/catalogStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

const SORT_OPTIONS: { key: SortKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'relevance', label: 'Pertinence', icon: 'sparkles-outline' },
  { key: 'popular', label: 'Popularité', icon: 'flame-outline' },
  { key: 'price-asc', label: 'Prix croissant', icon: 'arrow-up-outline' },
  { key: 'price-desc', label: 'Prix décroissant', icon: 'arrow-down-outline' },
  { key: 'rating', label: 'Mieux notés', icon: 'star-outline' },
  { key: 'newest', label: 'Nouveautés', icon: 'time-outline' },
];

const TAG_FILTERS: { tag: ProductTag; label: string }[] = [
  { tag: 'promo', label: 'En promo' },
  { tag: 'nouveaute', label: 'Nouveautés' },
  { tag: 'meilleure-vente', label: 'Best-sellers' },
  { tag: 'populaire', label: 'Populaires' },
  { tag: 'exclusivite', label: 'Exclusivités' },
];

const POPULAR_SEARCHES = ['Coran', 'Tahar Ben Jelloun', 'cahier', 'stylo BIC', 'bac maths', 'jeunesse'];

export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter, productColumns, width } = useResponsive();
  const params = useLocalSearchParams<{ q?: string; tag?: string; brand?: string; sale?: string; category?: string }>();
  const inputRef = useRef<TextInput>(null);

  const products = useProducts();
  const history = useUserDataStore((s) => s.searchHistory);
  const pushSearch = useUserDataStore((s) => s.pushSearch);
  const removeSearch = useUserDataStore((s) => s.removeSearch);
  const clearHistory = useUserDataStore((s) => s.clearSearchHistory);

  const [query, setQuery] = useState(params.q ?? '');
  /* Deferring keeps typing at 60 fps: the field updates immediately while the
     (heavier) result list re-renders at React's convenience. */
  const deferredQuery = useDeferredValue(query);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState<SortKey>('relevance');
  const [filters, setFilters] = useState<CatalogFilters>({
    tags: params.tag ? [params.tag as ProductTag] : undefined,
    brandIds: params.brand ? [params.brand] : undefined,
    onSaleOnly: params.sale === '1',
    categoryId: params.category,
  });

  const results = useMemo(
    () => queryProducts(products, { ...filters, query: deferredQuery || undefined, sort }),
    [products, filters, deferredQuery, sort],
  );

  const suggestions = useMemo(
    () => (query.length >= 2 ? suggestionsFor(products, query) : []),
    [products, query],
  );

  const activeFilterCount =
    (filters.tags?.length ?? 0) +
    (filters.brandIds?.length ?? 0) +
    (filters.categoryId ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.onSaleOnly ? 1 : 0) +
    (filters.minRating ? 1 : 0);

  const cardWidth = Math.floor(
    (Math.min(width, layout.maxContentWidth) - gutter * 2 - spacing.lg * (productColumns - 1)) / productColumns,
  );

  const submit = useCallback(
    (term: string) => {
      setQuery(term);
      pushSearch(term);
      inputRef.current?.blur();
    },
    [pushSearch],
  );

  const onVoiceSearch = useCallback(() => {
    /* Speech-to-text needs a native module and a permission prompt; wiring the
       UI now means the swap is a one-function change later. */
    toast.show({
      title: 'Recherche vocale',
      message: 'Dictez le titre ou l’auteur recherché après le bip.',
      tone: 'info',
      icon: 'mic',
    });
  }, [toast]);

  const showResults = deferredQuery.length >= 2 || activeFilterCount > 0;

  return (
    <Screen>
      {/* Search bar */}
      <View style={[styles.searchHeader, { paddingTop: insets.top + spacing.sm, paddingHorizontal: gutter }]}>
        <View
          style={[
            styles.field,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.colors.textMuted} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => submit(query)}
            placeholder="Livre, auteur, ISBN, fourniture…"
            placeholderTextColor={theme.colors.textMuted}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Champ de recherche"
            style={[
              styles.input,
              { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
            ]}
          />
          {query.length > 0 ? (
            <PressableScale onPress={() => setQuery('')} scaleTo={0.85} accessibilityLabel="Effacer">
              <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
            </PressableScale>
          ) : (
            <>
              <PressableScale onPress={onVoiceSearch} scaleTo={0.85} accessibilityLabel="Recherche vocale">
                <Ionicons name="mic-outline" size={19} color={theme.colors.textSecondary} />
              </PressableScale>
              <PressableScale
                onPress={() => router.push('/scanner')}
                scaleTo={0.85}
                accessibilityLabel="Scanner un code-barres"
              >
                <Ionicons name="barcode-outline" size={19} color={theme.colors.primary} />
              </PressableScale>
            </>
          )}
        </View>

        <View style={styles.toolbar}>
          <Chip
            label="Filtres"
            icon="options-outline"
            selected={activeFilterCount > 0}
            count={activeFilterCount || undefined}
            onPress={() => setFiltersOpen(true)}
          />
          <Chip
            label={SORT_OPTIONS.find((o) => o.key === sort)?.label ?? 'Trier'}
            icon="swap-vertical-outline"
            onPress={() => setSortOpen(true)}
          />
          {activeFilterCount > 0 && (
            <Chip label="Réinitialiser" icon="refresh-outline" onPress={() => setFilters({})} />
          )}
        </View>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        {showResults ? (
          <FlatList
            key={productColumns}
            data={results}
            keyExtractor={(item) => item.id}
            numColumns={productColumns}
            columnWrapperStyle={productColumns > 1 ? { gap: spacing.lg } : undefined}
            contentContainerStyle={[
              styles.results,
              { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['5xl'] },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="on-drag"
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={7}
            removeClippedSubviews={Platform.OS !== 'web'}
            ListHeaderComponent={
              <View style={styles.resultHeader}>
                <Text variant="footnote" color="secondary">
                  {pluralise(results.length, 'résultat')}
                  {deferredQuery ? ` pour « ${deferredQuery} »` : ''}
                </Text>
                {results.length > 0 && (
                  <Text variant="caption" color="muted">
                    à partir de {formatMoney(Math.min(...results.map((p) => p.price)))}
                  </Text>
                )}
              </View>
            }
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title="Aucun résultat"
                message={`Nous n’avons rien trouvé pour « ${deferredQuery} ». Essayez un autre terme ou élargissez vos filtres.`}
                actionLabel="Réinitialiser les filtres"
                onAction={() => setFilters({})}
                secondaryLabel="Scanner un code-barres"
                onSecondary={() => router.push('/scanner')}
              />
            }
            renderItem={({ item, index }) => (
              <Animated.View
                entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}
                layout={LinearTransition.springify().damping(20)}
              >
                <ProductCard product={item} width={cardWidth} />
              </Animated.View>
            )}
          />
        ) : (
          <Animated.ScrollView
            entering={FadeIn.duration(260)}
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.discover,
              { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['5xl'] },
            ]}
          >
            {suggestions.length > 0 && (
              <View style={styles.group}>
                <Text variant="overline" color="muted" uppercase>
                  Suggestions
                </Text>
                {suggestions.map((suggestion) => (
                  <PressableScale
                    key={suggestion}
                    onPress={() => submit(suggestion)}
                    scaleTo={0.99}
                    accessibilityLabel={suggestion}
                    style={styles.suggestion}
                  >
                    <Ionicons name="search-outline" size={16} color={theme.colors.textMuted} />
                    <Text variant="callout" style={{ flex: 1 }} numberOfLines={1}>
                      {suggestion}
                    </Text>
                    <Ionicons name="arrow-up-outline" size={15} color={theme.colors.textMuted} style={styles.tilt} />
                  </PressableScale>
                ))}
              </View>
            )}

            {history.length > 0 && (
              <View style={styles.group}>
                <View style={styles.groupHeader}>
                  <Text variant="overline" color="muted" uppercase>
                    Recherches récentes
                  </Text>
                  <PressableScale onPress={clearHistory} accessibilityLabel="Effacer l’historique">
                    <Text variant="caption" weight="semibold" color="primary" uppercase>
                      Effacer
                    </Text>
                  </PressableScale>
                </View>
                <View style={styles.chipWrap}>
                  {history.map((term) => (
                    <PressableScale
                      key={term}
                      onPress={() => submit(term)}
                      onLongPress={() => removeSearch(term)}
                      scaleTo={0.94}
                      accessibilityLabel={`Rechercher ${term}`}
                      style={[
                        styles.historyChip,
                        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                      ]}
                    >
                      <Ionicons name="time-outline" size={13} color={theme.colors.textMuted} />
                      <Text variant="footnote">{term}</Text>
                    </PressableScale>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.group}>
              <Text variant="overline" color="muted" uppercase>
                Recherches populaires
              </Text>
              <View style={styles.chipWrap}>
                {POPULAR_SEARCHES.map((term) => (
                  <Chip key={term} label={term} onPress={() => submit(term)} />
                ))}
              </View>
            </View>

            <View style={styles.group}>
              <Text variant="overline" color="muted" uppercase>
                Parcourir par rayon
              </Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.filter((c) => c.parentId).map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    count={category.productCount}
                    onPress={() => setFilters((f) => ({ ...f, categoryId: category.id }))}
                  />
                ))}
              </View>
            </View>

            <PressableScale
              onPress={() => router.push('/scanner')}
              scaleTo={0.98}
              accessibilityLabel="Scanner un ISBN"
              style={[styles.scanCard, { backgroundColor: theme.colors.primary }]}
            >
              <Ionicons name="barcode-outline" size={26} color={theme.colors.onPrimary} />
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="bold" style={{ color: theme.colors.onPrimary }}>
                  Scanner un ISBN
                </Text>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  Trouvez un livre en une seconde, code-barres à l’appui
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.8)" />
            </PressableScale>
          </Animated.ScrollView>
        )}
      </ContentWidth>

      {/* Sort sheet */}
      <Sheet visible={sortOpen} onClose={() => setSortOpen(false)} title="Trier les résultats" scrollable={false}>
        <View style={{ gap: spacing.xs }}>
          {SORT_OPTIONS.map((option) => (
            <PressableScale
              key={option.key}
              onPress={() => {
                setSort(option.key);
                setSortOpen(false);
              }}
              scaleTo={0.98}
              accessibilityLabel={option.label}
              style={[
                styles.sortRow,
                option.key === sort && { backgroundColor: theme.colors.primarySoft },
              ]}
            >
              <Ionicons
                name={option.icon}
                size={18}
                color={option.key === sort ? theme.colors.primary : theme.colors.textSecondary}
              />
              <Text
                variant="body"
                weight={option.key === sort ? 'semibold' : 'regular'}
                style={{ flex: 1 }}
              >
                {option.label}
              </Text>
              {option.key === sort && <Ionicons name="checkmark" size={18} color={theme.colors.primary} />}
            </PressableScale>
          ))}
        </View>
      </Sheet>

      {/* Filters sheet */}
      <Sheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtrer"
        subtitle={`${results.length} produit(s) correspondent`}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button label="Tout effacer" variant="secondary" onPress={() => setFilters({})} style={{ flex: 1 }} />
            <Button label="Voir les résultats" onPress={() => setFiltersOpen(false)} style={{ flex: 1.4 }} />
          </View>
        }
      >
        <FilterGroup title="Disponibilité">
          <Chip
            label="En stock uniquement"
            icon="checkmark-circle-outline"
            selected={Boolean(filters.inStockOnly)}
            onPress={() => setFilters((f) => ({ ...f, inStockOnly: !f.inStockOnly }))}
          />
          <Chip
            label="En promotion"
            icon="pricetag-outline"
            selected={Boolean(filters.onSaleOnly)}
            onPress={() => setFilters((f) => ({ ...f, onSaleOnly: !f.onSaleOnly }))}
          />
        </FilterGroup>

        <FilterGroup title="Sélections">
          {TAG_FILTERS.map((entry) => {
            const selected = filters.tags?.includes(entry.tag) ?? false;
            return (
              <Chip
                key={entry.tag}
                label={entry.label}
                selected={selected}
                onPress={() =>
                  setFilters((f) => ({
                    ...f,
                    tags: selected
                      ? f.tags?.filter((t) => t !== entry.tag)
                      : [...(f.tags ?? []), entry.tag],
                  }))
                }
              />
            );
          })}
        </FilterGroup>

        <FilterGroup title="Rayon">
          {CATEGORIES.filter((c) => c.parentId).map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              count={category.productCount}
              selected={filters.categoryId === category.id}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  categoryId: f.categoryId === category.id ? undefined : category.id,
                }))
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Marque / éditeur">
          {BRANDS.map((brand) => {
            const selected = filters.brandIds?.includes(brand.id) ?? false;
            return (
              <Chip
                key={brand.id}
                label={brand.name}
                selected={selected}
                onPress={() =>
                  setFilters((f) => ({
                    ...f,
                    brandIds: selected
                      ? f.brandIds?.filter((id) => id !== brand.id)
                      : [...(f.brandIds ?? []), brand.id],
                  }))
                }
              />
            );
          })}
        </FilterGroup>

        <View style={{ gap: spacing.md }}>
          <Text variant="footnote" weight="bold" uppercase color="secondary">
            Note minimum
          </Text>
          <SegmentedControl
            options={[
              { value: '0', label: 'Toutes' },
              { value: '3', label: '3★ +' },
              { value: '4', label: '4★ +' },
              { value: '4.5', label: '4,5★ +' },
            ]}
            value={String(filters.minRating ?? 0)}
            onChange={(value) =>
              setFilters((f) => ({ ...f, minRating: Number(value) || undefined }))
            }
          />
        </View>

        <View style={{ gap: spacing.md }}>
          <Text variant="footnote" weight="bold" uppercase color="secondary">
            Langue
          </Text>
          <View style={styles.chipWrap}>
            {(['fr', 'ar', 'en'] as const).map((code) => (
              <Chip
                key={code}
                label={{ fr: 'Français', ar: 'العربية', en: 'English' }[code]}
                selected={filters.language === code}
                onPress={() =>
                  setFilters((f) => ({ ...f, language: f.language === code ? undefined : code }))
                }
              />
            ))}
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text variant="footnote" weight="bold" uppercase color="secondary">
        {title}
      </Text>
      <View style={styles.chipWrap}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  searchHeader: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  input: {
    flex: 1,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  toolbar: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  results: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.xs,
  },
  discover: {
    gap: spacing['3xl'],
    paddingTop: spacing.lg,
  },
  group: {
    gap: spacing.md,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  tilt: {
    transform: [{ rotate: '-45deg' }],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
});
