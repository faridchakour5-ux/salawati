import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { ProductRow } from '@/components/product/ProductRow';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { FulfilmentMethod, Product } from '@/domain/models';
import { FREE_SHIPPING_THRESHOLD, computeTotals, useCartStore } from '@/store/cartStore';
import { useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

const FULFILMENT: { value: FulfilmentMethod; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string }[] = [
  { value: 'delivery', label: 'Livraison', icon: 'bicycle-outline', hint: '24–72 h' },
  { value: 'click-and-collect', label: 'Click & Collect', icon: 'storefront-outline', hint: 'Prêt en 1 h' },
  { value: 'in-store', label: 'En magasin', icon: 'bag-handle-outline', hint: 'Achat direct' },
];

export default function CartScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const products = useProducts();
  const cart = useCartStore();
  const [couponInput, setCouponInput] = useState('');

  const resolved = useMemo(
    () =>
      cart.lines
        .map((line) => ({ line, product: products.find((p) => p.id === line.productId) }))
        .filter((entry): entry is { line: (typeof cart.lines)[number]; product: Product } =>
          Boolean(entry.product),
        ),
    [cart.lines, products],
  );

  const totals = useMemo(
    () => computeTotals(cart.lines, products, { fulfilment: cart.fulfilment, couponCode: cart.couponCode }),
    [cart.lines, cart.fulfilment, cart.couponCode, products],
  );

  const applyCoupon = () => {
    const result = cart.applyCoupon(couponInput);
    toast.show({
      title: result.ok ? 'Code appliqué' : 'Code refusé',
      message: result.message,
      tone: result.ok ? 'success' : 'danger',
    });
    if (result.ok) setCouponInput('');
  };

  if (resolved.length === 0) {
    return (
      <Screen>
        <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
          <Text variant="display">Panier</Text>
        </View>
        <EmptyState
          icon="bag-outline"
          title="Votre panier est vide"
          message="Parcourez le catalogue ou scannez un code-barres en magasin pour ajouter vos premiers articles."
          actionLabel="Découvrir la boutique"
          onAction={() => router.push('/(shop)')}
          secondaryLabel="Scanner un produit"
          onSecondary={() => router.push('/scanner')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <Text variant="display">Panier</Text>
        <Text variant="callout" color="secondary">
          {pluralise(totals.itemCount, 'article')} · {pluralise(resolved.length, 'référence')}
        </Text>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: gutter, paddingBottom: 190 },
          ]}
        >
          {/* Free-shipping nudge */}
          {cart.fulfilment === 'delivery' && (
            <View
              style={[
                styles.shippingCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <View style={styles.shippingHead}>
                <Ionicons
                  name={totals.remainingForFreeShipping === 0 ? 'checkmark-circle' : 'bicycle-outline'}
                  size={17}
                  color={totals.remainingForFreeShipping === 0 ? theme.colors.success : theme.colors.primary}
                />
                <Text variant="footnote" weight="semibold" style={{ flex: 1 }}>
                  {totals.remainingForFreeShipping === 0
                    ? 'Livraison offerte débloquée 🎉'
                    : `Plus que ${formatMoney(totals.remainingForFreeShipping)} pour la livraison offerte`}
                </Text>
              </View>
              <ProgressBar
                value={(totals.subtotal - totals.discount) / FREE_SHIPPING_THRESHOLD}
                tone={totals.remainingForFreeShipping === 0 ? 'success' : 'primary'}
              />
            </View>
          )}

          {/* Fulfilment */}
          <View style={styles.group}>
            <Text variant="overline" color="muted" uppercase>
              Mode de retrait
            </Text>
            <View style={styles.fulfilmentRow}>
              {FULFILMENT.map((option) => {
                const active = cart.fulfilment === option.value;
                return (
                  <PressableScale
                    key={option.value}
                    onPress={() => cart.setFulfilment(option.value)}
                    scaleTo={0.96}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${option.label}, ${option.hint}`}
                    style={[
                      styles.fulfilmentCard,
                      {
                        backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={19}
                      color={active ? theme.colors.primary : theme.colors.textSecondary}
                    />
                    <Text variant="caption" weight={active ? 'bold' : 'medium'} align="center" numberOfLines={1}>
                      {option.label}
                    </Text>
                    <Text variant="caption" color="muted" align="center" style={{ fontSize: 9.5 }}>
                      {option.hint}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          {/* Lines */}
          <View style={styles.group}>
            <Text variant="overline" color="muted" uppercase>
              Vos articles
            </Text>
            {resolved.map(({ line, product }, index) => (
              <Animated.View
                key={product.id}
                entering={FadeInDown.delay(index * 45).duration(320)}
                layout={LinearTransition.springify().damping(20)}
              >
                <ProductRow
                  product={product}
                  showRating={false}
                  subtitle={`Réf. ${product.sku}`}
                  trailing={
                    <View style={styles.lineActions}>
                      <View style={[styles.stepper, { borderColor: theme.colors.border }]}>
                        <PressableScale
                          onPress={() => cart.decrement(product.id)}
                          scaleTo={0.85}
                          accessibilityLabel="Diminuer la quantité"
                          style={styles.stepperButton}
                        >
                          <Ionicons
                            name={line.quantity === 1 ? 'trash-outline' : 'remove'}
                            size={15}
                            color={line.quantity === 1 ? theme.colors.danger : theme.colors.text}
                          />
                        </PressableScale>
                        <Text variant="footnote" weight="bold" style={styles.stepperValue}>
                          {line.quantity}
                        </Text>
                        <PressableScale
                          onPress={() => cart.increment(product.id)}
                          scaleTo={0.85}
                          disabled={line.quantity >= product.stock}
                          accessibilityLabel="Augmenter la quantité"
                          style={styles.stepperButton}
                        >
                          <Ionicons name="add" size={15} color={theme.colors.text} />
                        </PressableScale>
                      </View>
                      <Text variant="caption" color="muted">
                        {formatMoney(product.price * line.quantity)}
                      </Text>
                    </View>
                  }
                />
                {index < resolved.length - 1 && <Divider />}
              </Animated.View>
            ))}
          </View>

          {/* Coupon */}
          <View style={styles.group}>
            <Text variant="overline" color="muted" uppercase>
              Code promo
            </Text>
            {cart.couponCode ? (
              <View
                style={[
                  styles.couponApplied,
                  { backgroundColor: theme.colors.successSoft, borderColor: theme.colors.success },
                ]}
              >
                <Ionicons name="pricetag" size={16} color={theme.colors.success} />
                <Text variant="subhead" weight="bold" style={{ flex: 1, color: theme.colors.success }}>
                  {cart.couponCode}
                </Text>
                <Text variant="footnote" weight="semibold" color="success">
                  −{formatMoney(totals.discount)}
                </Text>
                <PressableScale onPress={cart.removeCoupon} scaleTo={0.85} accessibilityLabel="Retirer le code">
                  <Ionicons name="close-circle" size={18} color={theme.colors.success} />
                </PressableScale>
              </View>
            ) : (
              <View style={styles.couponRow}>
                <View
                  style={[
                    styles.couponField,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <Ionicons name="pricetag-outline" size={17} color={theme.colors.textMuted} />
                  <TextInput
                    value={couponInput}
                    onChangeText={setCouponInput}
                    placeholder="RENTREE30"
                    placeholderTextColor={theme.colors.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    accessibilityLabel="Code promo"
                    style={[
                      styles.couponInput,
                      { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
                    ]}
                  />
                </View>
                <Button label="Appliquer" variant="secondary" onPress={applyCoupon} disabled={!couponInput.trim()} />
              </View>
            )}
          </View>

          {/* Summary */}
          <View
            style={[
              styles.summary,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <SummaryRow label="Sous-total" value={formatMoney(totals.subtotal)} />
            {totals.discount > 0 && (
              <SummaryRow label="Remise" value={`−${formatMoney(totals.discount)}`} tone="success" />
            )}
            <SummaryRow
              label="TVA"
              value={totals.tax === 0 ? 'Exonérée (livres)' : formatMoney(totals.tax)}
              muted={totals.tax === 0}
            />
            <SummaryRow
              label="Livraison"
              value={totals.shipping === 0 ? 'Offerte' : formatMoney(totals.shipping)}
              tone={totals.shipping === 0 ? 'success' : undefined}
            />
            <Divider spacing={spacing.sm} />
            <View style={styles.totalRow}>
              <Text variant="headline" weight="bold">
                Total
              </Text>
              <Text variant="title2" weight="extrabold">
                {formatMoney(totals.total)}
              </Text>
            </View>
            <View style={styles.pointsRow}>
              <Badge label={`+${totals.loyaltyPoints} points fidélité`} tone="primary" icon="gift-outline" />
            </View>
          </View>
        </ScrollView>
      </ContentWidth>

      {/* Sticky checkout bar */}
      <View
        style={[
          styles.checkoutBar,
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
            Total à payer
          </Text>
          <Text variant="title3" weight="extrabold">
            {formatMoney(totals.total)}
          </Text>
        </View>
        <Button
          label="Commander"
          icon="arrow-forward"
          iconPosition="trailing"
          size="lg"
          onPress={() => router.push('/checkout')}
        />
      </View>
    </Screen>
  );
}

function SummaryRow({
  label,
  value,
  tone,
  muted,
}: {
  label: string;
  value: string;
  tone?: 'success';
  muted?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text variant="callout" color="secondary">
        {label}
      </Text>
      <Text
        variant="callout"
        weight="semibold"
        color={tone === 'success' ? 'success' : muted ? 'muted' : 'default'}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.lg,
    gap: 2,
  },
  content: {
    gap: spacing['2xl'],
    paddingTop: spacing.sm,
  },
  group: {
    gap: spacing.md,
  },
  shippingCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  shippingHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fulfilmentRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fulfilmentCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  lineActions: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.xs,
    overflow: 'hidden',
  },
  stepperButton: {
    width: 32,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 22,
    textAlign: 'center',
  },
  couponRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  couponField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 46,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  couponInput: {
    flex: 1,
    padding: 0,
  },
  couponApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  summary: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  pointsRow: {
    marginTop: spacing.sm,
  },
  checkoutBar: {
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
