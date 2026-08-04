import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Badge } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/Pressable';
import { Rating } from '@/components/ui/Rating';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { Product, discountPercent, stockStateOf } from '@/domain/models';
import { useCartStore } from '@/store/cartStore';
import { useUserDataStore } from '@/store/userDataStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, spring } from '@/theme/tokens';
import { formatMoney } from '@/utils/format';

import { ProductCover } from './ProductCover';

export interface ProductCardProps {
  product: Product;
  width: number;
  style?: StyleProp<ViewStyle>;
  /** Hides the add-to-cart row for dense rails. */
  minimal?: boolean;
}

/**
 * The catalogue's workhorse.
 *
 * Everything a shopper needs to decide is on the face of the card: price and
 * the crossed-out original, the saving as a loud badge, availability, rating
 * volume, and both actions. Tapping “add” never navigates away — the whole
 * point of a grid is to keep browsing.
 */
export function ProductCard({ product, width, style, minimal = false }: ProductCardProps) {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();

  const addToCart = useCartStore((s) => s.add);
  const isFavorite = useUserDataStore((s) => s.favorites.includes(product.id));
  const toggleFavorite = useUserDataStore((s) => s.toggleFavorite);

  const heart = useSharedValue(0);
  const cartPulse = useSharedValue(0);

  const discount = discountPercent(product);
  const state = stockStateOf(product);
  const soldOut = state === 'out-of-stock';

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + heart.value * 0.35 }],
  }));

  const cartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + cartPulse.value * 0.12 }],
  }));

  const onToggleFavorite = useCallback(() => {
    const nowFavorite = toggleFavorite(product.id);
    heart.value = withSequence(
      withSpring(1, spring.bouncy),
      withTiming(0, { duration: 220 }),
    );
    toast.show({
      title: nowFavorite ? 'Ajouté aux favoris' : 'Retiré des favoris',
      message: product.name,
      tone: nowFavorite ? 'success' : 'default',
      icon: nowFavorite ? 'heart' : 'heart-outline',
    });
  }, [heart, product.id, product.name, toast, toggleFavorite]);

  const onAdd = useCallback(() => {
    if (soldOut) return;
    addToCart(product);
    cartPulse.value = withSequence(withSpring(1, spring.bouncy), withTiming(0, { duration: 200 }));
    toast.show({
      title: 'Ajouté au panier',
      message: product.name,
      tone: 'success',
      icon: 'bag-check',
      action: { label: 'Voir', onPress: () => router.push('/(shop)/cart') },
    });
  }, [addToCart, cartPulse, product, router, soldOut, toast]);

  const coverHeight = width * 1.3;

  return (
    <PressableScale
      onPress={() => router.push(`/product/${product.id}`)}
      scaleTo={0.97}
      haptic="light"
      accessibilityLabel={`${product.name}, ${formatMoney(product.price)}`}
      style={[{ width }, style]}
    >
      <View
        style={[
          styles.coverWrap,
          { backgroundColor: theme.colors.surfaceAlt, borderRadius: radius.md },
        ]}
      >
        <ProductCover
          product={product}
          width={width}
          height={coverHeight}
          cornerRadius={radius.md}
          showImprint={false}
        />

        <View style={styles.badges}>
          {discount !== null && <Badge label={`−${discount} %`} tone="sale" solid />}
          {product.tags.includes('nouveaute') && <Badge label="Nouveau" tone="primary" solid />}
          {product.tags.includes('exclusivite') && <Badge label="Exclu" tone="neutral" solid />}
        </View>

        <Animated.View style={[styles.favorite, heartStyle]}>
          <PressableScale
            onPress={onToggleFavorite}
            scaleTo={0.85}
            haptic="medium"
            accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            style={[styles.favoriteButton, { backgroundColor: theme.colors.overlay }]}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={17}
              color={isFavorite ? theme.colors.sale : theme.colors.text}
            />
          </PressableScale>
        </Animated.View>

        {soldOut && (
          <View style={[styles.soldOut, { backgroundColor: theme.colors.scrim }]}>
            <Badge label="Rupture" tone="danger" solid size="md" />
          </View>
        )}
      </View>

      <View style={styles.body}>
        {/* Forced left alignment: an Arabic subtitle would otherwise flip to
            the right edge and break the grid's vertical rhythm. */}
        <Text variant="caption" color="muted" numberOfLines={1} uppercase align="left">
          {product.author ?? product.subtitle ?? 'Papeterie'}
        </Text>

        <Text variant="subhead" weight="semibold" numberOfLines={2} style={styles.name}>
          {product.name}
        </Text>

        <Rating value={product.rating} count={product.reviewCount} size={11} />

        <View style={styles.priceRow}>
          <Text variant="headline" weight="extrabold" color={discount ? 'sale' : 'default'}>
            {formatMoney(product.price)}
          </Text>
          {product.compareAtPrice && (
            <Text variant="caption" color="muted" style={styles.strike}>
              {formatMoney(product.compareAtPrice)}
            </Text>
          )}
        </View>

        <StockLine state={state} stock={product.stock} />

        {!minimal && (
          <Animated.View style={cartStyle}>
            <PressableScale
              onPress={onAdd}
              disabled={soldOut}
              haptic="success"
              scaleTo={0.96}
              accessibilityLabel={`Ajouter ${product.name} au panier`}
              style={[
                styles.addButton,
                {
                  backgroundColor: soldOut ? theme.colors.surfaceSunken : theme.colors.primary,
                  borderRadius: radius.xs,
                },
              ]}
            >
              <Ionicons
                name={soldOut ? 'notifications-outline' : 'bag-add-outline'}
                size={15}
                color={soldOut ? theme.colors.textMuted : theme.colors.onPrimary}
              />
              <Text
                variant="caption"
                weight="bold"
                uppercase
                style={{ color: soldOut ? theme.colors.textMuted : theme.colors.onPrimary }}
              >
                {soldOut ? 'M’alerter' : 'Ajouter'}
              </Text>
            </PressableScale>
          </Animated.View>
        )}
      </View>
    </PressableScale>
  );
}

function StockLine({ state, stock }: { state: ReturnType<typeof stockStateOf>; stock: number }) {
  const theme = useTheme();
  const config = {
    'in-stock': { color: theme.colors.success, label: 'En stock' },
    'low-stock': {
      color: theme.colors.warning,
      label: stock === 1 ? 'Dernier exemplaire' : `Plus que ${stock}`,
    },
    'out-of-stock': { color: theme.colors.danger, label: 'Indisponible' },
  }[state];

  return (
    <View style={styles.stockRow}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text variant="caption" weight="medium" style={{ color: config.color }} numberOfLines={1}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  coverWrap: {
    position: 'relative',
  },
  badges: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    gap: 4,
    alignItems: 'flex-start',
  },
  favorite: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  favoriteButton: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOut: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingTop: spacing.md,
    gap: spacing.xs + 1,
  },
  name: {
    minHeight: 36,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginTop: 2,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    marginTop: spacing.sm,
  },
});
