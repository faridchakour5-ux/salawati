import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductCover } from '@/components/product/ProductCover';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { STORES } from '@/data/seed';
import { queryProducts } from '@/data/queries';
import { PaymentMethod, Product, stockStateOf } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatTime, pluralise } from '@/utils/format';

interface Ticket {
  product: Product;
  quantity: number;
}

const PAYMENTS: { value: PaymentMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'cash', label: 'Espèces', icon: 'cash-outline' },
  { value: 'card', label: 'Carte', icon: 'card-outline' },
  { value: 'mobile', label: 'Mobile', icon: 'phone-portrait-outline' },
  { value: 'store-credit', label: 'Avoir', icon: 'wallet-outline' },
];

/**
 * Point of sale.
 *
 * Optimised for one hand and a queue: search or scan on the left, a running
 * ticket on the right, and a single primary button that never moves. The sale
 * writes stock movements through the same store as the online channel, so the
 * two can never disagree about what is on the shelf.
 */
export default function PosScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter, isTablet } = useResponsive();

  const products = useProducts();
  const commitSale = useCatalogStore((s) => s.commitSale);
  const placeOrder = useOrderStore((s) => s.placeOrder);
  const user = useAuthStore((s) => s.user);
  const storeId = useAuthStore((s) => s.activeStoreId);

  const [query, setQuery] = useState('');
  const [ticket, setTicket] = useState<Ticket[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [cashGiven, setCashGiven] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receipt, setReceipt] = useState<{ reference: string; total: number; change: number; at: string } | null>(null);

  const results = useMemo(
    () => queryProducts(products, { query: query || undefined, inStockOnly: true, sort: 'popular' }).slice(0, 30),
    [products, query],
  );

  const subtotal = ticket.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const tax = ticket.reduce((sum, line) => sum + Math.round(line.product.price * line.quantity * line.product.taxRate), 0);
  const total = subtotal + tax;
  const itemCount = ticket.reduce((sum, line) => sum + line.quantity, 0);
  const change = Math.max(0, (Number(cashGiven.replace(',', '.')) || 0) * 100 - total);

  const store = STORES.find((s) => s.id === storeId) ?? STORES[0];

  const addLine = (product: Product) => {
    if (stockStateOf(product) === 'out-of-stock') return;
    setTicket((current) => {
      const existing = current.find((l) => l.product.id === product.id);
      if (existing) {
        return current.map((l) =>
          l.product.id === product.id ? { ...l, quantity: Math.min(product.stock, l.quantity + 1) } : l,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const setQuantity = (productId: string, delta: number) => {
    setTicket((current) =>
      current
        .map((l) => (l.product.id === productId ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    );
  };

  const finalise = () => {
    if (!user || ticket.length === 0) return;

    const order = placeOrder({
      user,
      lines: ticket.map((l) => ({
        productId: l.product.id,
        quantity: l.quantity,
        unitPrice: l.product.price,
        addedAt: new Date().toISOString(),
      })),
      products,
      totals: {
        subtotal,
        discount: 0,
        shipping: 0,
        tax,
        total,
        itemCount,
        remainingForFreeShipping: 0,
        loyaltyPoints: Math.round(total / 1000),
      },
      fulfilment: 'in-store',
      paymentMethod: payment,
      storeId,
    });

    commitSale(
      ticket.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      user.fullName,
      storeId,
    );

    setReceipt({ reference: order.reference, total, change: payment === 'cash' ? change : 0, at: order.createdAt });
    setTicket([]);
    setCashGiven('');
    setCheckoutOpen(false);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Caisse"
        subtitle={`${store.name} · ${user?.fullName ?? ''}`}
        right={
          <IconButton icon="barcode-outline" accessibilityLabel="Scanner" onPress={() => router.push('/scanner')} />
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <View style={[styles.body, isTablet && styles.bodyWide, { paddingHorizontal: gutter }]}>
          {/* Catalogue */}
          <View style={styles.catalogue}>
            <View style={[styles.search, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Ionicons name="search" size={17} color={theme.colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Article, ISBN, SKU…"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Rechercher un article"
                style={[
                  styles.searchInput,
                  { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
                ]}
              />
            </View>

            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              numColumns={isTablet ? 4 : 3}
              key={isTablet ? 'wide' : 'narrow'}
              columnWrapperStyle={{ gap: spacing.sm }}
              contentContainerStyle={styles.grid}
              showsVerticalScrollIndicator={false}
              removeClippedSubviews={Platform.OS !== 'web'}
              ListEmptyComponent={
                <EmptyState icon="search-outline" title="Aucun article" message="Aucun article en stock ne correspond." compact />
              }
              renderItem={({ item }) => (
                <PressableScale
                  onPress={() => addLine(item)}
                  scaleTo={0.93}
                  haptic="medium"
                  accessibilityLabel={`Ajouter ${item.name} au ticket`}
                  style={[styles.tile, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <ProductCover product={item} width={54} height={70} compact cornerRadius={radius.xs} />
                  <Text variant="caption" weight="semibold" numberOfLines={2} align="center">
                    {item.name}
                  </Text>
                  <Text variant="caption" weight="bold" color="primary">
                    {formatMoney(item.price, { showDecimals: false })}
                  </Text>
                </PressableScale>
              )}
            />
          </View>

          {/* Ticket */}
          <View style={[styles.ticket, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={styles.ticketHead}>
              <Text variant="subhead" weight="bold" style={{ flex: 1 }}>
                Ticket
              </Text>
              {ticket.length > 0 && (
                <PressableScale onPress={() => setTicket([])} accessibilityLabel="Vider le ticket">
                  <Text variant="caption" weight="bold" color="danger" uppercase>
                    Vider
                  </Text>
                </PressableScale>
              )}
            </View>

            {ticket.length === 0 ? (
              <View style={styles.ticketEmpty}>
                <Ionicons name="receipt-outline" size={26} color={theme.colors.textMuted} />
                <Text variant="caption" color="muted" align="center">
                  Touchez un article ou scannez un code-barres
                </Text>
              </View>
            ) : (
              <FlatList
                data={ticket}
                keyExtractor={(item) => item.product.id}
                style={{ maxHeight: isTablet ? undefined : 190 }}
                contentContainerStyle={{ gap: spacing.xs }}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Animated.View
                    entering={FadeInDown.duration(220)}
                    layout={LinearTransition.springify().damping(20)}
                    style={styles.ticketLine}
                  >
                    <View style={{ flex: 1 }}>
                      <Text variant="footnote" weight="semibold" numberOfLines={1}>
                        {item.product.name}
                      </Text>
                      <Text variant="caption" color="muted">
                        {formatMoney(item.product.price)} × {item.quantity}
                      </Text>
                    </View>
                    <View style={[styles.stepper, { borderColor: theme.colors.border }]}>
                      <PressableScale
                        onPress={() => setQuantity(item.product.id, -1)}
                        scaleTo={0.85}
                        accessibilityLabel="Retirer une unité"
                        style={styles.stepperButton}
                      >
                        <Ionicons name={item.quantity === 1 ? 'trash-outline' : 'remove'} size={14} color={theme.colors.text} />
                      </PressableScale>
                      <Text variant="caption" weight="bold" style={{ minWidth: 18, textAlign: 'center' }}>
                        {item.quantity}
                      </Text>
                      <PressableScale
                        onPress={() => setQuantity(item.product.id, 1)}
                        scaleTo={0.85}
                        accessibilityLabel="Ajouter une unité"
                        style={styles.stepperButton}
                      >
                        <Ionicons name="add" size={14} color={theme.colors.text} />
                      </PressableScale>
                    </View>
                    <Text variant="footnote" weight="bold" style={{ minWidth: 70, textAlign: 'right' }}>
                      {formatMoney(item.product.price * item.quantity)}
                    </Text>
                  </Animated.View>
                )}
              />
            )}

            <Divider spacing={spacing.sm} />

            <View style={styles.totalRow}>
              <Text variant="caption" color="muted" uppercase>
                {pluralise(itemCount, 'article')}
              </Text>
              <Text variant="title2" weight="extrabold">
                {formatMoney(total)}
              </Text>
            </View>

            <Button
              label="Encaisser"
              icon="card-outline"
              size="lg"
              fullWidth
              disabled={ticket.length === 0}
              onPress={() => setCheckoutOpen(true)}
            />
          </View>
        </View>
      </ContentWidth>

      {/* Payment sheet */}
      <Sheet
        visible={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Encaissement"
        subtitle={`${pluralise(itemCount, 'article')} · ${formatMoney(total)}`}
        footer={
          <Button label={`Valider ${formatMoney(total)}`} size="lg" fullWidth onPress={finalise} />
        }
      >
        <View style={styles.chipWrap}>
          {PAYMENTS.map((method) => (
            <Chip
              key={method.value}
              label={method.label}
              icon={method.icon}
              selected={payment === method.value}
              onPress={() => setPayment(method.value)}
            />
          ))}
        </View>

        {payment === 'cash' && (
          <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.md }}>
            <Text variant="footnote" weight="bold" uppercase color="secondary">
              Montant reçu
            </Text>
            <View style={[styles.cashField, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border }]}>
              <TextInput
                value={cashGiven}
                onChangeText={setCashGiven}
                placeholder={String(Math.ceil(total / 100))}
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Montant reçu"
                style={[
                  styles.cashInput,
                  { color: theme.colors.text, fontFamily: typeScale.title1.family, fontSize: 26 },
                ]}
              />
              <Text variant="title3" color="muted">
                DH
              </Text>
            </View>

            <View style={styles.quickCash}>
              {[Math.ceil(total / 100), 50, 100, 200, 500].map((amount, index) => (
                <Chip key={`${amount}-${index}`} label={`${amount} DH`} onPress={() => setCashGiven(String(amount))} />
              ))}
            </View>

            {change > 0 && (
              <View style={[styles.change, { backgroundColor: theme.colors.successSoft }]}>
                <Ionicons name="swap-horizontal" size={18} color={theme.colors.success} />
                <Text variant="subhead" weight="bold" color="success" style={{ flex: 1 }}>
                  Rendu : {formatMoney(change)}
                </Text>
              </View>
            )}
          </Animated.View>
        )}

        <View style={[styles.summary, { backgroundColor: theme.colors.surfaceAlt }]}>
          <Row label="Sous-total" value={formatMoney(subtotal)} />
          <Row label="TVA" value={tax === 0 ? 'Exonérée' : formatMoney(tax)} />
          <Divider spacing={spacing.xs} />
          <Row label="Total" value={formatMoney(total)} strong />
        </View>
      </Sheet>

      {/* Receipt */}
      <Sheet
        visible={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title="Vente enregistrée"
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button
              label="Imprimer"
              variant="secondary"
              icon="print-outline"
              style={{ flex: 1 }}
              onPress={() =>
                toast.show({
                  title: 'Envoi à l’imprimante',
                  message: 'Ticket transmis à l’imprimante thermique Bluetooth.',
                  tone: 'success',
                  icon: 'print',
                })
              }
            />
            <Button label="Nouvelle vente" style={{ flex: 1.3 }} onPress={() => setReceipt(null)} />
          </View>
        }
      >
        {receipt && (
          <Animated.View entering={ZoomIn.springify().damping(15)} style={{ alignItems: 'center', gap: spacing.md }}>
            <View style={[styles.receiptIcon, { backgroundColor: theme.colors.successSoft }]}>
              <Ionicons name="checkmark-circle" size={40} color={theme.colors.success} />
            </View>
            <Text variant="title2">{formatMoney(receipt.total)}</Text>
            <Badge label={receipt.reference} tone="primary" />
            <Text variant="caption" color="muted">
              {formatTime(receipt.at)} · {store.name}
            </Text>
            {receipt.change > 0 && (
              <Text variant="subhead" weight="bold" color="success">
                Rendu : {formatMoney(receipt.change)}
              </Text>
            )}
          </Animated.View>
        )}
      </Sheet>
    </Screen>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text variant="callout" color={strong ? 'default' : 'secondary'} weight={strong ? 'bold' : 'regular'}>
        {label}
      </Text>
      <Text variant="callout" weight={strong ? 'extrabold' : 'semibold'}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  bodyWide: {
    flexDirection: 'row',
  },
  catalogue: {
    flex: 1,
    gap: spacing.md,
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
  grid: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  ticket: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    padding: spacing.lg,
    gap: spacing.sm,
    minWidth: 280,
  },
  ticketHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketEmpty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  ticketLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.xs,
  },
  stepperButton: {
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cashField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    height: 62,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  cashInput: {
    flex: 1,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  quickCash: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  summary: {
    padding: spacing.lg,
    borderRadius: radius.sm,
    gap: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
