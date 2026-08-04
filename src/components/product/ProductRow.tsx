import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/Pressable';
import { Rating } from '@/components/ui/Rating';
import { Text } from '@/components/ui/Text';
import { Product, discountPercent, stockStateOf } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { formatMoney } from '@/utils/format';

import { ProductCover } from './ProductCover';

export interface ProductRowProps {
  product: Product;
  /** Trailing slot — quantity stepper in the cart, checkbox in compare, etc. */
  trailing?: React.ReactNode;
  /** Overrides the default navigation. */
  onPress?: () => void;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
  showRating?: boolean;
}

/** Horizontal list variant of `ProductCard`, used in search, cart and admin. */
export function ProductRow({
  product,
  trailing,
  onPress,
  subtitle,
  style,
  showRating = true,
}: ProductRowProps) {
  const theme = useTheme();
  const router = useRouter();
  const discount = discountPercent(product);
  const state = stockStateOf(product);

  return (
    <PressableScale
      onPress={onPress ?? (() => router.push(`/product/${product.id}`))}
      scaleTo={0.985}
      accessibilityLabel={product.name}
      style={[styles.row, style]}
    >
      <ProductCover product={product} width={62} height={82} compact cornerRadius={radius.xs} />

      <View style={styles.body}>
        <Text variant="caption" color="muted" numberOfLines={1} uppercase align="left">
          {subtitle ?? product.author ?? product.subtitle ?? product.sku}
        </Text>
        <Text variant="subhead" weight="semibold" numberOfLines={2}>
          {product.name}
        </Text>

        {showRating && <Rating value={product.rating} count={product.reviewCount} size={11} />}

        <View style={styles.priceRow}>
          <Text variant="headline" weight="bold" color={discount ? 'sale' : 'default'}>
            {formatMoney(product.price)}
          </Text>
          {product.compareAtPrice && (
            <Text variant="caption" color="muted" style={styles.strike}>
              {formatMoney(product.compareAtPrice)}
            </Text>
          )}
          {discount !== null && <Badge label={`−${discount} %`} tone="sale" solid />}
          {state === 'out-of-stock' && <Badge label="Rupture" tone="danger" />}
          {state === 'low-stock' && <Badge label={`${product.stock} restants`} tone="warning" />}
        </View>
      </View>

      {trailing ?? (
        <Ionicons name="chevron-forward" size={17} color={theme.colors.textMuted} />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  strike: {
    textDecorationLine: 'line-through',
  },
});
