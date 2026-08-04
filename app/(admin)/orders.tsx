import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { Badge, BadgeTone, Chip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { ORDER_STATUS_LABELS } from '@/data/seed';
import { Order, OrderStatus } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatRelative, pluralise } from '@/utils/format';

const TONE: Record<OrderStatus, BadgeTone> = {
  draft: 'neutral',
  pending: 'info',
  confirmed: 'info',
  preparing: 'warning',
  ready: 'primary',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'danger',
  returned: 'warning',
};

/** Next legal transition for each status — keeps the pipeline honest. */
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'shipped',
  shipped: 'delivered',
};

const FILTERS: { key: OrderStatus | 'all' | 'active'; label: string }[] = [
  { key: 'active', label: 'À traiter' },
  { key: 'all', label: 'Toutes' },
  { key: 'pending', label: 'Reçues' },
  { key: 'preparing', label: 'Préparation' },
  { key: 'ready', label: 'Prêtes' },
  { key: 'shipped', label: 'Expédiées' },
  { key: 'delivered', label: 'Livrées' },
  { key: 'cancelled', label: 'Annulées' },
];

/**
 * Order pipeline.
 *
 * Built around one gesture: advance the order to its next state. Everything
 * else — filters, totals, customer detail — is in service of finding the
 * order that needs that gesture.
 */
export default function AdminOrdersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const orders = useOrderStore((s) => s.orders);
  const advanceStatus = useOrderStore((s) => s.advanceStatus);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const user = useAuthStore((s) => s.user);

  const [filter, setFilter] = useState<OrderStatus | 'all' | 'active'>('active');
  const [selected, setSelected] = useState<Order | null>(null);

  const results = useMemo(() => {
    if (filter === 'all') return orders;
    if (filter === 'active') {
      return orders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready', 'shipped'].includes(o.status));
    }
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const revenue = results.reduce((sum, o) => sum + (o.status === 'cancelled' ? 0 : o.total), 0);
  const pending = orders.filter((o) => o.status === 'pending').length;

  const advance = (order: Order) => {
    const next = NEXT[order.status];
    if (!next) return;
    advanceStatus(order.id, next, user?.fullName ?? 'Équipe');
    toast.show({
      title: ORDER_STATUS_LABELS[next],
      message: `${order.reference} · ${order.customerName}`,
      tone: 'success',
      icon: 'checkmark-circle',
    });
    setSelected(null);
  };

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <Text variant="display">Commandes</Text>
        <Text variant="footnote" color="secondary">
          {pluralise(results.length, 'commande')} · {formatMoney(revenue, { compact: true, showDecimals: false })}
        </Text>

        <View style={styles.statRow}>
          <StatTile label="À confirmer" value={String(pending)} icon="hourglass-outline" tone={pending ? 'warning' : 'success'} style={{ flex: 1 }} />
          <StatTile
            label="Livrées ce mois"
            value={String(orders.filter((o) => o.status === 'delivered').length)}
            icon="checkmark-done-outline"
            tone="success"
            style={{ flex: 1 }}
          />
        </View>

        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
          renderItem={({ item }) => (
            <Chip label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
          )}
        />
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          ListEmptyComponent={
            <EmptyState icon="receipt-outline" title="Aucune commande" message="Aucune commande dans ce filtre." compact />
          }
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}
              layout={LinearTransition.springify().damping(20)}
            >
              <PressableScale
                onPress={() => setSelected(item)}
                scaleTo={0.985}
                accessibilityLabel={`Commande ${item.reference} de ${item.customerName}`}
                style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={styles.cardHead}>
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="bold">
                      {item.reference}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {item.customerName} · {formatRelative(item.createdAt)}
                    </Text>
                  </View>
                  <Badge label={ORDER_STATUS_LABELS[item.status]} tone={TONE[item.status]} />
                </View>

                <View style={styles.cardMeta}>
                  <Ionicons
                    name={
                      item.fulfilment === 'delivery'
                        ? 'bicycle-outline'
                        : item.fulfilment === 'click-and-collect'
                          ? 'storefront-outline'
                          : 'bag-handle-outline'
                    }
                    size={15}
                    color={theme.colors.textSecondary}
                  />
                  <Text variant="caption" color="secondary" style={{ flex: 1 }} numberOfLines={1}>
                    {pluralise(item.lines.reduce((s, l) => s + l.quantity, 0), 'article')} ·{' '}
                    {item.payment.status === 'paid' ? 'payée' : 'à encaisser'}
                  </Text>
                  <Text variant="subhead" weight="extrabold">
                    {formatMoney(item.total)}
                  </Text>
                </View>

                {NEXT[item.status] && (
                  <Button
                    label={`Passer à « ${ORDER_STATUS_LABELS[NEXT[item.status]!]} »`}
                    size="sm"
                    icon="arrow-forward"
                    iconPosition="trailing"
                    fullWidth
                    onPress={() => advance(item)}
                  />
                )}
              </PressableScale>
            </Animated.View>
          )}
        />
      </ContentWidth>

      {/* Detail sheet */}
      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.reference}
        subtitle={selected ? `${selected.customerName} · ${formatRelative(selected.createdAt)}` : undefined}
        footer={
          selected && (
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button
                label="Détail"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => {
                  const id = selected.id;
                  setSelected(null);
                  router.push(`/orders/${id}`);
                }}
              />
              {NEXT[selected.status] ? (
                <Button
                  label="Étape suivante"
                  style={{ flex: 1.4 }}
                  onPress={() => advance(selected)}
                />
              ) : (
                <Button
                  label="Annuler la commande"
                  variant="danger"
                  style={{ flex: 1.4 }}
                  disabled={selected.status === 'cancelled'}
                  onPress={() => {
                    cancelOrder(selected.id, user?.fullName ?? 'Équipe');
                    toast.show({ title: 'Commande annulée', message: selected.reference, tone: 'warning' });
                    setSelected(null);
                  }}
                />
              )}
            </View>
          )
        }
      >
        {selected && (
          <>
            <View style={styles.detailGrid}>
              <Detail label="Statut" value={ORDER_STATUS_LABELS[selected.status]} />
              <Detail
                label="Mode"
                value={
                  selected.fulfilment === 'delivery'
                    ? 'Livraison'
                    : selected.fulfilment === 'click-and-collect'
                      ? 'Click & Collect'
                      : 'En magasin'
                }
              />
              <Detail label="Paiement" value={selected.payment.status === 'paid' ? 'Réglée' : 'En attente'} />
              <Detail label="Canal" value={selected.channel === 'pos' ? 'Caisse' : 'En ligne'} />
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Articles
              </Text>
              {selected.lines.map((line, index) => (
                <View key={`${line.productId}-${index}`} style={styles.lineRow}>
                  <Text variant="callout" style={{ flex: 1 }} numberOfLines={1}>
                    {line.quantity} × {line.name}
                  </Text>
                  <Text variant="callout" weight="semibold">
                    {formatMoney(line.unitPrice * line.quantity)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.totalBox, { backgroundColor: theme.colors.surfaceAlt }]}>
              <Text variant="headline" weight="bold" style={{ flex: 1 }}>
                Total
              </Text>
              <Text variant="title2" weight="extrabold">
                {formatMoney(selected.total)}
              </Text>
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailCell}>
      <Text variant="caption" color="muted" uppercase>
        {label}
      </Text>
      <Text variant="subhead" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  list: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  detailCell: {
    flexBasis: '44%',
    flexGrow: 1,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    padding: spacing.lg,
    borderRadius: radius.sm,
  },
});
