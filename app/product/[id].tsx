import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductCover } from '@/components/product/ProductCover';
import { ProductRail } from '@/components/product/ProductRail';
import { Badge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { Rating } from '@/components/ui/Rating';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { brandById, categoryById } from '@/data/catalog';
import { similarTo } from '@/data/queries';
import { PRIMARY_STORE } from '@/data/seed';
import { discountPercent, stockStateOf } from '@/domain/models';
import { useCartStore } from '@/store/cartStore';
import { useProducts } from '@/store/catalogStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import {
  formatBarcode,
  formatDate,
  formatMoney,
  formatNumber,
  formatRelative,
  pluralise,
} from '@/utils/format';

type Tab = 'description' | 'details' | 'reviews';

export default function ProductScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { width, gutter, isTablet } = useResponsive();
  const { id } = useLocalSearchParams<{ id: string }>();

  const products = useProducts();
  const product = products.find((p) => p.id === id);

  const addToCart = useCartStore((s) => s.add);
  const cartLine = useCartStore((s) => s.lines.find((l) => l.productId === id));
  const isFavorite = useUserDataStore((s) => (id ? s.favorites.includes(id) : false));
  const toggleFavorite = useUserDataStore((s) => s.toggleFavorite);
  const toggleWishlist = useUserDataStore((s) => s.toggleWishlist);
  const toggleCompare = useUserDataStore((s) => s.toggleCompare);
  const markViewed = useUserDataStore((s) => s.markViewed);

  const [tab, setTab] = useState<Tab>('description');
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  useEffect(() => {
    if (id) markViewed(id);
  }, [id, markViewed]);

  const similar = useMemo(
    () => (product ? similarTo(products, product) : []),
    [products, product],
  );

  const heroHeight = Math.min(width * 0.95, 400);

  /* Parallax: the cover drifts at half speed and fades as the sheet rises. */
  const heroStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [-120, 0, heroHeight], [-60, 0, heroHeight * 0.5], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-160, 0], [1.22, 1], Extrapolation.CLAMP) },
    ],
    opacity: interpolate(scrollY.value, [heroHeight * 0.35, heroHeight * 0.8], [1, 0], Extrapolation.CLAMP),
  }));

  if (!product) {
    return (
      <Screen>
        <ScreenHeader title="Produit" />
        <EmptyState
          icon="alert-circle-outline"
          title="Produit introuvable"
          message="Cette référence n’existe plus ou a été retirée du catalogue."
          actionLabel="Retour à la boutique"
          onAction={() => router.replace('/(shop)')}
        />
      </Screen>
    );
  }

  const discount = discountPercent(product);
  const state = stockStateOf(product);
  const soldOut = state === 'out-of-stock';
  const category = categoryById(product.categoryId);
  const brand = brandById(product.brandId);

  const ratingHistogram = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: product.reviews.filter((r) => r.rating === star).length,
  }));
  const reviewTotal = Math.max(1, product.reviews.length);

  return (
    <Screen>
      {/* Hero */}
      <Animated.View
        style={[
          styles.hero,
          { height: heroHeight + insets.top, backgroundColor: category?.accent ?? theme.colors.primary },
          heroStyle,
        ]}
      >
        <View style={[styles.heroInner, { paddingTop: insets.top + layout.headerCollapsed }]}>
          <ProductCover
            product={product}
            width={heroHeight * 0.46}
            height={heroHeight * 0.62}
            cornerRadius={radius.md}
            style={theme.elevation[4]}
          />
        </View>
      </Animated.View>

      {/* Floating over the hero: keeping the header in flow would push the
          sheet down by its own height and open a gap under the cover. */}
      <View style={styles.floatingHeader} pointerEvents="box-none">
        <ScreenHeader
          title=""
          transparent
          bordered={false}
          right={
            <>
              <IconButton
                icon="git-compare-outline"
                accessibilityLabel="Comparer ce produit"
                onPress={() => {
                  const result = toggleCompare(product.id);
                  toast.show({
                    title: result.ok ? 'Comparateur mis à jour' : 'Comparateur plein',
                    message: result.message ?? product.name,
                    tone: result.ok ? 'success' : 'warning',
                  });
                }}
              />
              <IconButton
                icon={isFavorite ? 'heart' : 'heart-outline'}
                color={isFavorite ? theme.colors.sale : undefined}
                accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                onPress={() => {
                  const now = toggleFavorite(product.id);
                  toast.show({
                    title: now ? 'Ajouté aux favoris' : 'Retiré des favoris',
                    message: product.name,
                    tone: now ? 'success' : 'default',
                  });
                }}
              />
            </>
          }
        />
      </View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: heroHeight, paddingBottom: 140 }}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.colors.bg, paddingHorizontal: gutter },
          ]}
        >
          <ContentWidth>
            {/* Title block */}
            <Animated.View entering={FadeInDown.duration(340)} style={styles.titleBlock}>
              <View style={styles.badgeRow}>
                {category && <Badge label={category.name} tone="primary" />}
                {discount !== null && <Badge label={`−${discount} %`} tone="sale" solid />}
                {product.tags.includes('nouveaute') && <Badge label="Nouveauté" tone="neutral" solid />}
              </View>

              <Text variant="title1">{product.name}</Text>
              {product.subtitle && (
                <Text variant="callout" color="secondary">
                  {product.subtitle}
                </Text>
              )}
              {product.author && (
                <PressableScale
                  onPress={() => router.push(`/(shop)/search?q=${encodeURIComponent(product.author!)}`)}
                  scaleTo={0.97}
                  accessibilityLabel={`Voir les livres de ${product.author}`}
                  style={styles.authorRow}
                >
                  <Ionicons name="person-circle-outline" size={17} color={theme.colors.primary} />
                  <Text variant="subhead" weight="semibold" color="primary">
                    {product.author}
                  </Text>
                </PressableScale>
              )}

              <View style={styles.ratingRow}>
                <Rating value={product.rating} size={15} showValue={false} />
                <Text variant="footnote" weight="bold">
                  {product.rating.toFixed(1).replace('.', ',')}
                </Text>
                <Text variant="footnote" color="muted">
                  · {pluralise(product.reviewCount, 'avis')}
                </Text>
                <Text variant="footnote" color="muted">
                  · {pluralise(product.soldCount, 'vendu', 'vendus')}
                </Text>
              </View>
            </Animated.View>

            {/* Price */}
            <View style={styles.priceBlock}>
              <View style={styles.priceRow}>
                <Text variant="display" weight="extrabold" color={discount ? 'sale' : 'default'}>
                  {formatMoney(product.price)}
                </Text>
                {product.compareAtPrice && (
                  <View style={{ gap: 2 }}>
                    <Text variant="callout" color="muted" style={styles.strike}>
                      {formatMoney(product.compareAtPrice)}
                    </Text>
                    <Text variant="caption" weight="bold" color="sale">
                      Économisez {formatMoney(product.compareAtPrice - product.price)}
                    </Text>
                  </View>
                )}
              </View>
              <Text variant="caption" color="muted">
                {product.taxRate === 0 ? 'Prix TTC · livres exonérés de TVA' : 'Prix TTC, TVA 20 % incluse'}
              </Text>
            </View>

            {/* Availability */}
            <View
              style={[
                styles.stockCard,
                {
                  backgroundColor:
                    state === 'in-stock'
                      ? theme.colors.successSoft
                      : state === 'low-stock'
                        ? theme.colors.warningSoft
                        : theme.colors.dangerSoft,
                },
              ]}
            >
              <Ionicons
                name={
                  state === 'in-stock'
                    ? 'checkmark-circle'
                    : state === 'low-stock'
                      ? 'alert-circle'
                      : 'close-circle'
                }
                size={20}
                color={
                  state === 'in-stock'
                    ? theme.colors.success
                    : state === 'low-stock'
                      ? theme.colors.warning
                      : theme.colors.danger
                }
              />
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="bold">
                  {state === 'in-stock'
                    ? 'En stock'
                    : state === 'low-stock'
                      ? `Bientôt épuisé — ${product.stock} restants`
                      : 'Rupture de stock'}
                </Text>
                <Text variant="caption" color="secondary">
                  {state === 'out-of-stock'
                    ? 'Réapprovisionnement prévu sous 7 jours'
                    : `Rayon ${product.shelf} · ${PRIMARY_STORE.name}`}
                </Text>
              </View>
              {state !== 'out-of-stock' && (
                <Text variant="footnote" weight="bold" color="secondary">
                  {formatNumber(product.stock)}
                </Text>
              )}
            </View>

            {/* Delivery options */}
            <View style={styles.deliveryGrid}>
              <DeliveryOption icon="bicycle-outline" title="Livraison 24–72 h" detail="Offerte dès 300 DH" />
              <DeliveryOption icon="storefront-outline" title="Retrait en 1 h" detail={PRIMARY_STORE.city} />
              <DeliveryOption icon="repeat-outline" title="Retour 14 jours" detail="Satisfait ou remboursé" />
              <DeliveryOption icon="shield-checkmark-outline" title="Paiement sécurisé" detail="Carte, mobile, espèces" />
            </View>

            {/* Tabs */}
            <View style={styles.tabsBlock}>
              <SegmentedControl<Tab>
                options={[
                  { value: 'description', label: 'Description' },
                  { value: 'details', label: 'Détails' },
                  { value: 'reviews', label: 'Avis', badge: product.reviews.length },
                ]}
                value={tab}
                onChange={setTab}
              />

              {tab === 'description' && (
                <Animated.View entering={FadeInDown.duration(280)} style={{ gap: spacing.md }}>
                  <Text variant="body" color="secondary">
                    {product.description}
                  </Text>
                </Animated.View>
              )}

              {tab === 'details' && (
                <Animated.View entering={FadeInDown.duration(280)} style={styles.specs}>
                  <Spec label="Référence" value={product.sku} />
                  <Spec label={product.kind === 'book' ? 'ISBN' : 'EAN'} value={formatBarcode(product.barcode)} />
                  {brand && <Spec label={brand.kind === 'publisher' ? 'Éditeur' : 'Marque'} value={brand.name} />}
                  {category && <Spec label="Rayon" value={category.name} />}
                  {product.language && (
                    <Spec
                      label="Langue"
                      value={{ fr: 'Français', ar: 'Arabe', en: 'Anglais' }[product.language]}
                    />
                  )}
                  {product.pageCount && <Spec label="Pages" value={formatNumber(product.pageCount)} />}
                  {product.publishedYear && <Spec label="Parution" value={String(product.publishedYear)} />}
                  <Spec label="Emplacement" value={product.shelf} />
                  <Spec label="Ajouté le" value={formatDate(product.createdAt)} />
                </Animated.View>
              )}

              {tab === 'reviews' && (
                <Animated.View entering={FadeInDown.duration(280)} style={{ gap: spacing.xl }}>
                  <View style={styles.reviewSummary}>
                    <View style={styles.reviewScore}>
                      <Text variant="display" weight="extrabold">
                        {product.rating.toFixed(1).replace('.', ',')}
                      </Text>
                      <Rating value={product.rating} size={13} showValue={false} />
                      <Text variant="caption" color="muted">
                        {pluralise(product.reviewCount, 'avis')}
                      </Text>
                    </View>
                    <View style={styles.histogram}>
                      {ratingHistogram.map((row) => (
                        <View key={row.star} style={styles.histogramRow}>
                          <Text variant="caption" color="muted" style={{ width: 12 }}>
                            {row.star}
                          </Text>
                          <Ionicons name="star" size={10} color={theme.colors.star} />
                          <ProgressBar value={row.count / reviewTotal} height={5} style={{ flex: 1 }} />
                          <Text variant="caption" color="muted" style={{ width: 18, textAlign: 'right' }}>
                            {row.count}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <Divider />

                  {product.reviews.map((review) => (
                    <View key={review.id} style={styles.review}>
                      <View style={styles.reviewHead}>
                        <Text variant="subhead" weight="semibold">
                          {review.author}
                        </Text>
                        {review.verifiedPurchase && (
                          <Badge label="Achat vérifié" tone="success" icon="checkmark-circle" />
                        )}
                        <Text variant="caption" color="muted" style={{ marginLeft: 'auto' }}>
                          {formatRelative(review.createdAt)}
                        </Text>
                      </View>
                      <Rating value={review.rating} size={12} showValue={false} />
                      <Text variant="subhead" weight="semibold">
                        {review.title}
                      </Text>
                      <Text variant="callout" color="secondary">
                        {review.body}
                      </Text>
                    </View>
                  ))}

                  <Button
                    label="Écrire un avis"
                    variant="secondary"
                    icon="create-outline"
                    fullWidth
                    onPress={() =>
                      toast.show({
                        title: 'Merci !',
                        message: 'La rédaction d’avis arrive dans la prochaine version.',
                        tone: 'info',
                      })
                    }
                  />
                </Animated.View>
              )}
            </View>
          </ContentWidth>
        </View>

        {similar.length > 0 && (
          <View style={{ marginTop: spacing['3xl'] }}>
            <ProductRail title="Produits similaires" eyebrow="Vous aimerez aussi" products={similar} />
          </View>
        )}
      </Animated.ScrollView>

      {/* Sticky purchase bar */}
      <View
        style={[
          styles.buyBar,
          {
            backgroundColor: theme.colors.bgElevated,
            borderTopColor: theme.colors.border,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            paddingHorizontal: gutter,
          },
        ]}
      >
        <PressableScale
          onPress={() => {
            toggleWishlist(product.id);
            toast.show({ title: 'Liste de souhaits mise à jour', message: product.name, tone: 'success' });
          }}
          scaleTo={0.92}
          accessibilityLabel="Ajouter à la liste de souhaits"
          style={[styles.wishButton, { borderColor: theme.colors.border }]}
        >
          <Ionicons name="bookmark-outline" size={19} color={theme.colors.text} />
        </PressableScale>

        <Button
          label={soldOut ? 'Me prévenir du retour' : cartLine ? `Dans le panier (${cartLine.quantity})` : 'Ajouter au panier'}
          icon={soldOut ? 'notifications-outline' : 'bag-add-outline'}
          size="lg"
          fullWidth
          style={{ flex: 1 }}
          onPress={() => {
            if (soldOut) {
              toast.show({
                title: 'Alerte enregistrée',
                message: 'Nous vous préviendrons dès le retour en stock.',
                tone: 'info',
              });
              return;
            }
            addToCart(product);
            toast.show({
              title: 'Ajouté au panier',
              message: product.name,
              tone: 'success',
              icon: 'bag-check',
              action: { label: 'Panier', onPress: () => router.push('/(shop)/cart') },
            });
          }}
        />

        {!isTablet ? null : (
          <Button label="Commander" variant="sale" size="lg" onPress={() => router.push('/checkout')} />
        )}
      </View>
    </Screen>
  );
}

function DeliveryOption({
  icon,
  title,
  detail,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.deliveryCard,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      <Ionicons name={icon} size={18} color={theme.colors.primary} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" weight="bold" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" color="muted" numberOfLines={1} style={{ fontSize: 10 }}>
          {detail}
        </Text>
      </View>
    </View>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.spec}>
      <Text variant="callout" color="secondary">
        {label}
      </Text>
      <Text variant="callout" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  heroInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing['3xl'],
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.xl,
    gap: spacing['2xl'],
    minHeight: 500,
  },
  titleBlock: {
    gap: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  priceBlock: {
    gap: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  stockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
  },
  deliveryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  deliveryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    minWidth: '46%',
    flexGrow: 1,
  },
  tabsBlock: {
    gap: spacing.xl,
  },
  specs: {
    gap: spacing.sm,
  },
  spec: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.lg,
  },
  reviewSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  reviewScore: {
    alignItems: 'center',
    gap: 3,
  },
  histogram: {
    flex: 1,
    gap: 6,
  },
  histogramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  review: {
    gap: 5,
  },
  reviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  wishButton: {
    width: 54,
    height: 54,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
