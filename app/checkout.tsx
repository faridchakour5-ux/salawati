import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/Pressable';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { STORES } from '@/data/seed';
import { Address, Order, PaymentMethod } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { computeTotals, useCartStore } from '@/store/cartStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, pluralise } from '@/utils/format';

type Step = 'delivery' | 'payment' | 'review';

const PAYMENTS: {
  value: PaymentMethod;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'cash-on-delivery', label: 'Paiement à la livraison', hint: 'Espèces au coursier', icon: 'cash-outline' },
  { value: 'card', label: 'Carte bancaire', hint: 'CMI · 3-D Secure', icon: 'card-outline' },
  { value: 'mobile', label: 'Paiement mobile', hint: 'Wallet marocain', icon: 'phone-portrait-outline' },
  { value: 'store-credit', label: 'Avoir Salawati', hint: 'Solde de votre compte', icon: 'wallet-outline' },
];

const STEPS: { key: Step; label: string }[] = [
  { key: 'delivery', label: 'Livraison' },
  { key: 'payment', label: 'Paiement' },
  { key: 'review', label: 'Récapitulatif' },
];

export default function CheckoutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const addLoyaltyPoints = useAuthStore((s) => s.addLoyaltyPoints);
  const activeStoreId = useAuthStore((s) => s.activeStoreId);
  const cart = useCartStore();
  const products = useProducts();
  const commitSale = useCatalogStore((s) => s.commitSale);
  const placeOrder = useOrderStore((s) => s.placeOrder);
  const pushNotification = useNotificationStore((s) => s.push);

  const [step, setStep] = useState<Step>('delivery');
  const [placing, setPlacing] = useState(false);
  const [confirmed, setConfirmed] = useState<Order | null>(null);
  const [address, setAddress] = useState<Address>(
    user?.addresses[0] ?? {
      id: 'adr-new',
      label: 'Domicile',
      line1: '',
      city: 'Casablanca',
      postalCode: '',
      country: 'Maroc',
      isDefault: true,
    },
  );

  const totals = useMemo(
    () => computeTotals(cart.lines, products, { fulfilment: cart.fulfilment, couponCode: cart.couponCode }),
    [cart.lines, cart.fulfilment, cart.couponCode, products],
  );

  const pickupStore = STORES.find((s) => s.id === (cart.pickupStoreId ?? activeStoreId)) ?? STORES[0];

  const canContinue =
    step !== 'delivery' ||
    cart.fulfilment !== 'delivery' ||
    (address.line1.trim().length > 3 && address.city.trim().length > 1);

  const submit = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    setPlacing(true);
    /* Payment authorisation would happen here; the local write is what makes
       the flow work offline, and the sync queue replays it later. */
    await new Promise((resolve) => setTimeout(resolve, 900));

    const order = placeOrder({
      user,
      lines: cart.lines,
      products,
      totals,
      fulfilment: cart.fulfilment,
      paymentMethod: cart.paymentMethod,
      storeId: pickupStore.id,
      address: cart.fulfilment === 'delivery' ? address : undefined,
      couponCode: cart.couponCode,
    });

    commitSale(
      cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      user.fullName,
      pickupStore.id,
    );
    addLoyaltyPoints(totals.loyaltyPoints);
    pushNotification({
      kind: 'order-received',
      title: 'Commande confirmée',
      body: `${order.reference} · ${formatMoney(order.total)}`,
      href: `/orders/${order.id}`,
    });

    cart.clear();
    setPlacing(false);
    setConfirmed(order);
  };

  /* ---------------- Confirmation ---------------- */
  if (confirmed) {
    return (
      <Screen>
        <ScreenHeader title="" showBack={false} bordered={false} />
        <ScrollView contentContainerStyle={[styles.success, { paddingHorizontal: gutter }]}>
          <Animated.View
            entering={ZoomIn.springify().damping(14)}
            style={[styles.successIcon, { backgroundColor: theme.colors.successSoft }]}
          >
            <Ionicons name="checkmark-circle" size={54} color={theme.colors.success} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120).duration(360)} style={{ alignItems: 'center', gap: spacing.sm }}>
            <Text variant="title1" align="center">
              Merci pour votre commande !
            </Text>
            <Text variant="callout" color="secondary" align="center" style={{ maxWidth: 340 }}>
              Votre commande {confirmed.reference} est enregistrée. Vous recevrez une notification à
              chaque étape.
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(220).duration(360)}
            style={[styles.receipt, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <ReceiptRow label="Référence" value={confirmed.reference} />
            <ReceiptRow label="Articles" value={pluralise(confirmed.lines.reduce((s, l) => s + l.quantity, 0), 'article')} />
            <ReceiptRow
              label="Mode"
              value={
                confirmed.fulfilment === 'delivery'
                  ? 'Livraison à domicile'
                  : confirmed.fulfilment === 'click-and-collect'
                    ? `Retrait · ${pickupStore.city}`
                    : 'Achat en magasin'
              }
            />
            <ReceiptRow label="Paiement" value={PAYMENTS.find((p) => p.value === confirmed.payment.method)?.label ?? '—'} />
            <Divider spacing={spacing.sm} />
            <View style={styles.receiptTotal}>
              <Text variant="headline" weight="bold">
                Total payé
              </Text>
              <Text variant="title2" weight="extrabold">
                {formatMoney(confirmed.total)}
              </Text>
            </View>
            <Badge
              label={`+${confirmed.loyaltyPointsEarned} points fidélité gagnés`}
              tone="primary"
              icon="gift-outline"
            />
          </Animated.View>

          <View style={styles.successActions}>
            <Button
              label="Suivre ma commande"
              icon="navigate-outline"
              fullWidth
              size="lg"
              onPress={() => router.replace(`/orders/${confirmed.id}`)}
            />
            <Button
              label="Continuer mes achats"
              variant="secondary"
              fullWidth
              size="lg"
              onPress={() => router.replace('/(shop)')}
            />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  /* ---------------- Flow ---------------- */
  const stepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <Screen>
      <ScreenHeader title="Commander" subtitle={`Étape ${stepIndex + 1} sur ${STEPS.length}`} />

      {/* Stepper */}
      <View style={[styles.stepper, { paddingHorizontal: gutter }]}>
        {STEPS.map((entry, index) => {
          const done = index < stepIndex;
          const active = index === stepIndex;
          return (
            <React.Fragment key={entry.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: done || active ? theme.colors.primary : theme.colors.surfaceSunken,
                      borderColor: active ? theme.colors.primary : 'transparent',
                    },
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={13} color={theme.colors.onPrimary} />
                  ) : (
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{ color: active ? theme.colors.onPrimary : theme.colors.textMuted }}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>
                <Text variant="caption" weight={active ? 'bold' : 'medium'} color={active ? 'default' : 'muted'}>
                  {entry.label}
                </Text>
              </View>
              {index < STEPS.length - 1 && (
                <View style={[styles.stepLine, { backgroundColor: done ? theme.colors.primary : theme.colors.border }]} />
              )}
            </React.Fragment>
          );
        })}
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          {step === 'delivery' && (
            <Animated.View entering={FadeIn.duration(240)} style={{ gap: spacing.xl }}>
              {cart.fulfilment === 'delivery' ? (
                <>
                  <Text variant="title3">Adresse de livraison</Text>
                  <Input
                    label="Libellé"
                    value={address.label}
                    onChangeText={(label) => setAddress((a) => ({ ...a, label }))}
                    placeholder="Domicile, bureau…"
                    icon="pricetag-outline"
                  />
                  <Input
                    label="Adresse"
                    value={address.line1}
                    onChangeText={(line1) => setAddress((a) => ({ ...a, line1 }))}
                    placeholder="Rue, numéro, étage"
                    icon="home-outline"
                  />
                  <View style={{ flexDirection: 'row', gap: spacing.md }}>
                    <Input
                      label="Ville"
                      value={address.city}
                      onChangeText={(city) => setAddress((a) => ({ ...a, city }))}
                      containerStyle={{ flex: 1.4 }}
                      icon="location-outline"
                    />
                    <Input
                      label="Code postal"
                      value={address.postalCode}
                      onChangeText={(postalCode) => setAddress((a) => ({ ...a, postalCode }))}
                      keyboardType="number-pad"
                      containerStyle={{ flex: 1 }}
                    />
                  </View>
                  <Input
                    label="Instructions (optionnel)"
                    value={cart.note}
                    onChangeText={cart.setNote}
                    placeholder="Sonner à l’interphone…"
                    icon="chatbox-ellipses-outline"
                  />
                </>
              ) : (
                <>
                  <Text variant="title3">Magasin de retrait</Text>
                  {STORES.map((store) => {
                    const active = store.id === pickupStore.id;
                    return (
                      <PressableScale
                        key={store.id}
                        onPress={() => cart.setPickupStore(store.id)}
                        scaleTo={0.98}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={store.name}
                        style={[
                          styles.optionCard,
                          {
                            backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
                            borderColor: active ? theme.colors.primary : theme.colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name={active ? 'radio-button-on' : 'radio-button-off'}
                          size={20}
                          color={active ? theme.colors.primary : theme.colors.textMuted}
                        />
                        <View style={{ flex: 1 }}>
                          <Text variant="subhead" weight="semibold">
                            {store.name}
                          </Text>
                          <Text variant="caption" color="secondary">
                            {store.address} · {store.city}
                          </Text>
                          <Text variant="caption" color="muted">
                            {store.openingHours}
                          </Text>
                        </View>
                        {store.isPrimary && <Badge label="Principal" tone="primary" />}
                      </PressableScale>
                    );
                  })}
                </>
              )}
            </Animated.View>
          )}

          {step === 'payment' && (
            <Animated.View entering={FadeIn.duration(240)} style={{ gap: spacing.md }}>
              <Text variant="title3">Mode de paiement</Text>
              {PAYMENTS.filter(
                (p) => cart.fulfilment === 'delivery' || p.value !== 'cash-on-delivery',
              ).map((payment) => {
                const active = cart.paymentMethod === payment.value;
                return (
                  <PressableScale
                    key={payment.value}
                    onPress={() => cart.setPaymentMethod(payment.value)}
                    scaleTo={0.98}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={payment.label}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={active ? theme.colors.primary : theme.colors.textMuted}
                    />
                    <View style={[styles.payIcon, { backgroundColor: theme.colors.surfaceAlt }]}>
                      <Ionicons name={payment.icon} size={18} color={theme.colors.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="semibold">
                        {payment.label}
                      </Text>
                      <Text variant="caption" color="muted">
                        {payment.hint}
                      </Text>
                    </View>
                  </PressableScale>
                );
              })}

              <View style={[styles.secureNote, { backgroundColor: theme.colors.surfaceAlt }]}>
                <Ionicons name="lock-closed" size={15} color={theme.colors.success} />
                <Text variant="caption" color="secondary" style={{ flex: 1 }}>
                  Connexion chiffrée. Vos données bancaires ne transitent jamais par nos serveurs.
                </Text>
              </View>
            </Animated.View>
          )}

          {step === 'review' && (
            <Animated.View entering={FadeIn.duration(240)} style={{ gap: spacing.xl }}>
              <Text variant="title3">Récapitulatif</Text>

              <View style={[styles.summary, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                {cart.lines.map((line) => {
                  const product = products.find((p) => p.id === line.productId);
                  if (!product) return null;
                  return (
                    <View key={line.productId} style={styles.summaryLine}>
                      <Text variant="callout" style={{ flex: 1 }} numberOfLines={1}>
                        {line.quantity} × {product.name}
                      </Text>
                      <Text variant="callout" weight="semibold">
                        {formatMoney(product.price * line.quantity)}
                      </Text>
                    </View>
                  );
                })}

                <Divider spacing={spacing.sm} />

                <SummaryRow label="Sous-total" value={formatMoney(totals.subtotal)} />
                {totals.discount > 0 && (
                  <SummaryRow label={`Remise ${cart.couponCode ?? ''}`} value={`−${formatMoney(totals.discount)}`} />
                )}
                <SummaryRow label="TVA" value={totals.tax === 0 ? 'Exonérée' : formatMoney(totals.tax)} />
                <SummaryRow label="Livraison" value={totals.shipping === 0 ? 'Offerte' : formatMoney(totals.shipping)} />

                <Divider spacing={spacing.sm} />
                <View style={styles.receiptTotal}>
                  <Text variant="headline" weight="bold">
                    Total
                  </Text>
                  <Text variant="title2" weight="extrabold">
                    {formatMoney(totals.total)}
                  </Text>
                </View>
              </View>

              <View style={[styles.reviewBlock, { borderColor: theme.colors.border }]}>
                <ReviewLine
                  icon={cart.fulfilment === 'delivery' ? 'bicycle-outline' : 'storefront-outline'}
                  title={cart.fulfilment === 'delivery' ? 'Livraison à domicile' : 'Retrait en magasin'}
                  detail={
                    cart.fulfilment === 'delivery'
                      ? `${address.line1 || 'Adresse à compléter'}, ${address.city}`
                      : `${pickupStore.name} · ${pickupStore.openingHours}`
                  }
                  onEdit={() => setStep('delivery')}
                />
                <Divider />
                <ReviewLine
                  icon="card-outline"
                  title={PAYMENTS.find((p) => p.value === cart.paymentMethod)?.label ?? 'Paiement'}
                  detail={PAYMENTS.find((p) => p.value === cart.paymentMethod)?.hint ?? ''}
                  onEdit={() => setStep('payment')}
                />
              </View>
            </Animated.View>
          )}
        </ScrollView>
      </ContentWidth>

      {/* Action bar */}
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.colors.bgElevated,
            borderTopColor: theme.colors.border,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            paddingHorizontal: gutter,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="muted" uppercase>
            Total
          </Text>
          <Text variant="title3" weight="extrabold">
            {formatMoney(totals.total)}
          </Text>
        </View>
        <Button
          label={step === 'review' ? 'Payer maintenant' : 'Continuer'}
          icon={step === 'review' ? 'lock-closed-outline' : 'arrow-forward'}
          iconPosition={step === 'review' ? 'leading' : 'trailing'}
          size="lg"
          loading={placing}
          disabled={!canContinue}
          onPress={() => {
            if (step === 'delivery') setStep('payment');
            else if (step === 'payment') setStep('review');
            else void submit();
          }}
        />
      </View>
    </Screen>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryLine}>
      <Text variant="callout" color="secondary">
        {label}
      </Text>
      <Text variant="callout" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryLine}>
      <Text variant="callout" color="secondary">
        {label}
      </Text>
      <Text variant="callout" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

function ReviewLine({
  icon,
  title,
  detail,
  onEdit,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  onEdit: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.reviewLine}>
      <Ionicons name={icon} size={19} color={theme.colors.primary} />
      <View style={{ flex: 1 }}>
        <Text variant="subhead" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" color="secondary" numberOfLines={2}>
          {detail}
        </Text>
      </View>
      <PressableScale onPress={onEdit} accessibilityLabel={`Modifier ${title}`}>
        <Text variant="caption" weight="bold" color="primary" uppercase>
          Modifier
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  stepItem: {
    alignItems: 'center',
    gap: 5,
  },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginBottom: 18,
  },
  content: {
    paddingBottom: 140,
    paddingTop: spacing.sm,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  payIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginTop: spacing.sm,
  },
  summary: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.sm,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.lg,
  },
  receiptTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  reviewBlock: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  reviewLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  success: {
    alignItems: 'center',
    gap: spacing.xl,
    paddingTop: spacing['3xl'],
    paddingBottom: spacing['5xl'],
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receipt: {
    width: '100%',
    maxWidth: 420,
    padding: spacing.xl,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.sm,
  },
  successActions: {
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
  },
});
