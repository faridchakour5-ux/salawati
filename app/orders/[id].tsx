import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductRow } from '@/components/product/ProductRow';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { ORDER_STATUS_LABELS, STORES } from '@/data/seed';
import { OrderStatus } from '@/domain/models';
import { useProducts } from '@/store/catalogStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatRelative, formatTime, pluralise } from '@/utils/format';

import { STATUS_TONE } from './index';

/** The happy path, in order. Cancelled/returned orders short-circuit it. */
const PIPELINE: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered'];

export default function OrderDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { gutter } = useResponsive();
  const { id } = useLocalSearchParams<{ id: string }>();

  const order = useOrderStore((s) => s.orders.find((o) => o.id === id));
  const deliveries = useOrderStore((s) => s.deliveries);
  const requestReturn = useOrderStore((s) => s.requestReturn);
  const products = useProducts();

  if (!order) {
    return (
      <Screen>
        <ScreenHeader title="Commande" />
        <EmptyState
          icon="receipt-outline"
          title="Commande introuvable"
          message="Cette commande n’existe plus."
          actionLabel="Mes commandes"
          onAction={() => router.replace('/orders')}
        />
      </Screen>
    );
  }

  const delivery = deliveries.find((d) => d.orderId === order.id);
  const store = STORES.find((s) => s.id === order.storeId);
  const currentIndex = PIPELINE.indexOf(order.status);
  const aborted = order.status === 'cancelled' || order.status === 'returned';
  const itemCount = order.lines.reduce((sum, l) => sum + l.quantity, 0);

  return (
    <Screen>
      <ScreenHeader
        title={order.reference}
        subtitle={`${formatDate(order.createdAt)} · ${pluralise(itemCount, 'article')}`}
      />

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          {/* Status hero */}
          <Animated.View
            entering={FadeInDown.duration(320)}
            style={[styles.hero, { backgroundColor: theme.colors.primary }]}
          >
            <View style={styles.heroTop}>
              <Badge label={ORDER_STATUS_LABELS[order.status]} tone="neutral" solid />
              <Text variant="caption" style={{ color: 'rgba(255,255,255,0.75)' }}>
                Mis à jour {formatRelative(order.updatedAt)}
              </Text>
            </View>
            <Text variant="title2" style={{ color: '#FFFFFF' }}>
              {order.status === 'delivered'
                ? 'Commande livrée 🎉'
                : order.status === 'cancelled'
                  ? 'Commande annulée'
                  : order.status === 'shipped'
                    ? 'En cours de livraison'
                    : order.status === 'ready'
                      ? 'Prête au retrait'
                      : 'Commande en préparation'}
            </Text>
            {delivery && (
              <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.85)' }}>
                {delivery.carrier} · suivi {delivery.trackingNumber} · {delivery.driver}
              </Text>
            )}
          </Animated.View>

          {/* Timeline */}
          {!aborted && (
            <View style={styles.section}>
              <Text variant="overline" color="muted" uppercase>
                Suivi
              </Text>
              <View style={styles.timeline}>
                {PIPELINE.filter(
                  (status) => order.fulfilment === 'delivery' || status !== 'shipped',
                ).map((status, index, list) => {
                  const reached = PIPELINE.indexOf(status) <= currentIndex;
                  const event = order.timeline.find((e) => e.status === status);
                  return (
                    <View key={status} style={styles.timelineRow}>
                      <View style={styles.timelineGutter}>
                        <View
                          style={[
                            styles.timelineDot,
                            {
                              backgroundColor: reached ? theme.colors.primary : theme.colors.surfaceSunken,
                              borderColor: reached ? theme.colors.primary : theme.colors.border,
                            },
                          ]}
                        >
                          {reached && <Ionicons name="checkmark" size={11} color={theme.colors.onPrimary} />}
                        </View>
                        {index < list.length - 1 && (
                          <View
                            style={[
                              styles.timelineLine,
                              { backgroundColor: reached ? theme.colors.primary : theme.colors.border },
                            ]}
                          />
                        )}
                      </View>
                      <View style={styles.timelineBody}>
                        <Text
                          variant="subhead"
                          weight={reached ? 'semibold' : 'regular'}
                          color={reached ? 'default' : 'muted'}
                        >
                          {ORDER_STATUS_LABELS[status]}
                        </Text>
                        {event && (
                          <Text variant="caption" color="muted">
                            {formatDate(event.at, 'short')} à {formatTime(event.at)}
                            {event.actor ? ` · ${event.actor}` : ''}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Items */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              Articles
            </Text>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              {order.lines.map((line, index) => {
                const product = products.find((p) => p.id === line.productId);
                return (
                  <View key={`${line.productId}-${index}`}>
                    {product ? (
                      <ProductRow
                        product={product}
                        showRating={false}
                        subtitle={`Réf. ${line.sku}`}
                        trailing={
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text variant="footnote" weight="bold">
                              ×{line.quantity}
                            </Text>
                            <Text variant="caption" color="muted">
                              {formatMoney(line.unitPrice * line.quantity)}
                            </Text>
                          </View>
                        }
                      />
                    ) : (
                      <View style={styles.missingLine}>
                        <Text variant="subhead" style={{ flex: 1 }}>
                          {line.name}
                        </Text>
                        <Text variant="footnote" weight="bold">
                          ×{line.quantity}
                        </Text>
                      </View>
                    )}
                    {index < order.lines.length - 1 && <Divider />}
                  </View>
                );
              })}
            </View>
          </View>

          {/* Totals */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              Paiement
            </Text>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, padding: spacing.lg, gap: spacing.sm }]}>
              <Row label="Sous-total" value={formatMoney(order.subtotal)} />
              {order.discountTotal > 0 && (
                <Row label={`Remise ${order.couponCode ?? ''}`} value={`−${formatMoney(order.discountTotal)}`} />
              )}
              <Row label="TVA" value={order.taxTotal === 0 ? 'Exonérée' : formatMoney(order.taxTotal)} />
              <Row label="Livraison" value={order.shippingTotal === 0 ? 'Offerte' : formatMoney(order.shippingTotal)} />
              <Divider spacing={spacing.sm} />
              <View style={styles.totalRow}>
                <Text variant="headline" weight="bold">
                  Total
                </Text>
                <Text variant="title2" weight="extrabold">
                  {formatMoney(order.total)}
                </Text>
              </View>
              <Badge
                label={
                  order.payment.status === 'paid'
                    ? 'Payée'
                    : order.payment.status === 'refunded'
                      ? 'Remboursée'
                      : 'En attente de paiement'
                }
                tone={order.payment.status === 'paid' ? 'success' : order.payment.status === 'refunded' ? 'warning' : 'info'}
              />
            </View>
          </View>

          {/* Fulfilment */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              {order.fulfilment === 'delivery' ? 'Livraison' : 'Retrait'}
            </Text>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, padding: spacing.lg, gap: 4 }]}>
              {order.fulfilment === 'delivery' && order.address ? (
                <>
                  <Text variant="subhead" weight="semibold">
                    {order.address.label}
                  </Text>
                  <Text variant="callout" color="secondary">
                    {order.address.line1}
                  </Text>
                  <Text variant="callout" color="secondary">
                    {order.address.postalCode} {order.address.city}, {order.address.country}
                  </Text>
                </>
              ) : (
                <>
                  <Text variant="subhead" weight="semibold">
                    {store?.name ?? 'Magasin Salawati'}
                  </Text>
                  <Text variant="callout" color="secondary">
                    {store?.address}
                  </Text>
                  <Text variant="caption" color="muted">
                    {store?.openingHours}
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Button
              label="Télécharger la facture"
              variant="secondary"
              icon="document-text-outline"
              fullWidth
              onPress={() =>
                toast.show({
                  title: 'Facture générée',
                  message: `${order.reference} · PDF prêt à imprimer`,
                  tone: 'success',
                  icon: 'document-text',
                })
              }
            />
            <Button
              label="Contacter la librairie"
              variant="secondary"
              icon="chatbubbles-outline"
              fullWidth
              onPress={() => router.push('/chat')}
            />
            {order.status === 'delivered' && (
              <Button
                label="Demander un retour"
                variant="danger"
                icon="repeat-outline"
                fullWidth
                onPress={() => {
                  requestReturn(order.id, 'Demande depuis l’application');
                  toast.show({
                    title: 'Retour demandé',
                    message: 'Notre équipe revient vers vous sous 24 h.',
                    tone: 'success',
                  });
                }}
              />
            )}
          </View>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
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
  content: {
    gap: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  hero: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  section: {
    gap: spacing.md,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingHorizontal: spacing.lg,
  },
  timeline: {
    paddingLeft: spacing.xs,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timelineGutter: {
    alignItems: 'center',
    width: 22,
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 26,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: spacing.lg,
    gap: 1,
  },
  missingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  actions: {
    gap: spacing.md,
  },
});
