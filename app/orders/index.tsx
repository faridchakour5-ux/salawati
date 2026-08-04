import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { ORDER_STATUS_LABELS } from '@/data/seed';
import { OrderStatus } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatRelative, pluralise } from '@/utils/format';

type Tab = 'orders' | 'invoices' | 'returns' | 'reservations';

export const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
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

/**
 * Everything the customer has bought, in one place.
 *
 * Invoices, returns and reservations live behind segments rather than separate
 * screens — they are all views of the same order history, and splitting them
 * would mean three near-empty pages.
 */
export default function OrdersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { gutter } = useResponsive();
  const params = useLocalSearchParams<{ tab?: Tab }>();

  const user = useAuthStore((s) => s.user);
  const orders = useOrderStore((s) => s.orders);
  const invoices = useOrderStore((s) => s.invoices);
  const returns = useOrderStore((s) => s.returns);
  const reservations = useOrderStore((s) => s.reservations);

  const [tab, setTab] = useState<Tab>(params.tab ?? 'orders');

  const myOrders = useMemo(
    () => (user ? orders.filter((o) => o.customerId === user.id) : orders.slice(0, 8)),
    [orders, user],
  );
  const myInvoices = useMemo(
    () => invoices.filter((i) => myOrders.some((o) => o.id === i.orderId)),
    [invoices, myOrders],
  );

  const counts = {
    orders: myOrders.length,
    invoices: myInvoices.length,
    returns: returns.length,
    reservations: reservations.length,
  };

  return (
    <Screen>
      <ScreenHeader title="Mes commandes" subtitle={pluralise(myOrders.length, 'commande')} />

      <View style={{ paddingHorizontal: gutter, paddingVertical: spacing.md }}>
        <SegmentedControl<Tab>
          options={[
            { value: 'orders', label: 'Commandes', badge: counts.orders },
            { value: 'invoices', label: 'Factures' },
            { value: 'returns', label: 'Retours' },
            { value: 'reservations', label: 'Réserv.' },
          ]}
          value={tab}
          onChange={setTab}
          size="sm"
        />
      </View>

      <ContentWidth style={{ flex: 1 }}>
        {tab === 'orders' && (
          <FlatList
            data={myOrders}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="receipt-outline"
                title="Aucune commande"
                message="Vos commandes apparaîtront ici avec leur suivi en temps réel."
                actionLabel="Découvrir la boutique"
                onAction={() => router.push('/(shop)')}
              />
            }
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(320)}>
                <PressableScale
                  onPress={() => router.push(`/orders/${item.id}`)}
                  scaleTo={0.98}
                  accessibilityLabel={`Commande ${item.reference}`}
                  style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <View style={styles.cardHead}>
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="bold">
                        {item.reference}
                      </Text>
                      <Text variant="caption" color="muted">
                        {formatDate(item.createdAt)} · {formatRelative(item.createdAt)}
                      </Text>
                    </View>
                    <Badge label={ORDER_STATUS_LABELS[item.status]} tone={STATUS_TONE[item.status]} />
                  </View>

                  <View style={styles.cardBody}>
                    <Ionicons
                      name={
                        item.fulfilment === 'delivery'
                          ? 'bicycle-outline'
                          : item.fulfilment === 'click-and-collect'
                            ? 'storefront-outline'
                            : 'bag-handle-outline'
                      }
                      size={16}
                      color={theme.colors.textSecondary}
                    />
                    <Text variant="caption" color="secondary" style={{ flex: 1 }} numberOfLines={1}>
                      {pluralise(item.lines.reduce((s, l) => s + l.quantity, 0), 'article')} ·{' '}
                      {item.lines[0]?.name}
                      {item.lines.length > 1 ? ` +${item.lines.length - 1}` : ''}
                    </Text>
                    <Text variant="subhead" weight="extrabold">
                      {formatMoney(item.total)}
                    </Text>
                  </View>
                </PressableScale>
              </Animated.View>
            )}
          />
        )}

        {tab === 'invoices' && (
          <FlatList
            data={myInvoices}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            ListEmptyComponent={
              <EmptyState icon="document-text-outline" title="Aucune facture" message="Vos factures seront disponibles ici après paiement." compact />
            }
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <View style={styles.cardHead}>
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="bold">
                      {item.number}
                    </Text>
                    <Text variant="caption" color="muted">
                      Émise le {formatDate(item.issuedAt)}
                    </Text>
                  </View>
                  <Badge
                    label={item.status === 'paid' ? 'Payée' : item.status === 'overdue' ? 'En retard' : 'Émise'}
                    tone={item.status === 'paid' ? 'success' : item.status === 'overdue' ? 'danger' : 'info'}
                  />
                </View>
                <View style={styles.cardBody}>
                  <Text variant="callout" weight="extrabold" style={{ flex: 1 }}>
                    {formatMoney(item.total)}
                  </Text>
                  <Button label="PDF" size="sm" variant="secondary" icon="download-outline" onPress={() => router.push(`/orders/${item.orderId}`)} />
                </View>
              </View>
            )}
          />
        )}

        {tab === 'returns' && (
          <FlatList
            data={returns}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            ListEmptyComponent={
              <EmptyState icon="repeat-outline" title="Aucun retour" message="Vous pouvez demander un retour sous 14 jours depuis le détail d’une commande." compact />
            }
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <View style={styles.cardHead}>
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="bold">
                      {item.orderReference}
                    </Text>
                    <Text variant="caption" color="muted">
                      {item.reason}
                    </Text>
                  </View>
                  <Badge
                    label={
                      { requested: 'Demandé', approved: 'Approuvé', refunded: 'Remboursé', rejected: 'Refusé' }[item.status]
                    }
                    tone={
                      item.status === 'refunded' ? 'success' : item.status === 'rejected' ? 'danger' : 'warning'
                    }
                  />
                </View>
                <Text variant="callout" weight="semibold">
                  Remboursement : {formatMoney(item.refundAmount)}
                </Text>
              </View>
            )}
          />
        )}

        {tab === 'reservations' && (
          <FlatList
            data={reservations}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            ListEmptyComponent={
              <EmptyState icon="bookmark-outline" title="Aucune réservation" message="Réservez un livre en magasin, nous le gardons 48 h au comptoir." compact />
            }
            renderItem={({ item }) => (
              <PressableScale
                onPress={() => router.push(`/product/${item.productId}`)}
                scaleTo={0.98}
                accessibilityLabel={item.productName}
                style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={styles.cardHead}>
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="bold" numberOfLines={1}>
                      {item.productName}
                    </Text>
                    <Text variant="caption" color="muted">
                      {item.quantity} ex. · expire {formatRelative(item.expiresAt)}
                    </Text>
                  </View>
                  <Badge
                    label={
                      { active: 'Active', collected: 'Retirée', expired: 'Expirée', cancelled: 'Annulée' }[item.status]
                    }
                    tone={item.status === 'active' ? 'primary' : item.status === 'collected' ? 'success' : 'neutral'}
                  />
                </View>
              </PressableScale>
            )}
          />
        )}
      </ContentWidth>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
    paddingBottom: spacing['5xl'],
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
