import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, Chip } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { CUSTOMERS } from '@/data/seed';
import { LoyaltyTier, User } from '@/domain/models';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatNumber, formatRelative, pluralise } from '@/utils/format';
import { normalise } from '@/utils/search';

const TIER_LABEL: Record<LoyaltyTier, string> = {
  bronze: 'Bronze',
  silver: 'Argent',
  gold: 'Or',
  platinum: 'Platine',
};

type Filter = 'all' | 'gold' | 'inactive';

/** Customer directory with per-customer lifetime value and order history. */
export default function CustomersScreen() {
  const theme = useTheme();
  const { gutter } = useResponsive();
  const orders = useOrderStore((s) => s.orders);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<User | null>(null);

  /* Lifetime value is derived, never stored: an order edit must move it. */
  const spendByCustomer = useMemo(() => {
    const map = new Map<string, { total: number; count: number; last?: string }>();
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      const current = map.get(order.customerId) ?? { total: 0, count: 0 };
      map.set(order.customerId, {
        total: current.total + order.total,
        count: current.count + 1,
        last: !current.last || order.createdAt > current.last ? order.createdAt : current.last,
      });
    }
    return map;
  }, [orders]);

  const results = useMemo(() => {
    const q = normalise(query);
    return CUSTOMERS.filter((customer) => {
      if (q && !normalise(`${customer.fullName} ${customer.email} ${customer.phone ?? ''}`).includes(q)) {
        return false;
      }
      if (filter === 'gold') return customer.loyaltyTier === 'gold' || customer.loyaltyTier === 'platinum';
      if (filter === 'inactive') return !customer.active;
      return true;
    }).sort((a, b) => (spendByCustomer.get(b.id)?.total ?? 0) - (spendByCustomer.get(a.id)?.total ?? 0));
  }, [query, filter, spendByCustomer]);

  const totalValue = [...spendByCustomer.values()].reduce((sum, entry) => sum + entry.total, 0);
  const selectedOrders = selected ? orders.filter((o) => o.customerId === selected.id) : [];

  return (
    <Screen>
      <ScreenHeader title="Clients" subtitle={pluralise(CUSTOMERS.length, 'client')} />

      <View style={[styles.toolbar, { paddingHorizontal: gutter }]}>
        <View style={styles.statRow}>
          <StatTile label="Clients actifs" value={formatNumber(CUSTOMERS.filter((c) => c.active).length)} icon="people-outline" tone="primary" style={{ flex: 1 }} />
          <StatTile label="CA cumulé" value={formatMoney(totalValue, { compact: true, showDecimals: false })} icon="cash-outline" tone="success" style={{ flex: 1 }} />
        </View>

        <View style={[styles.search, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Ionicons name="search" size={17} color={theme.colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Nom, e-mail, téléphone…"
            placeholderTextColor={theme.colors.textMuted}
            accessibilityLabel="Rechercher un client"
            style={[
              styles.searchInput,
              { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
            ]}
          />
        </View>

        <View style={styles.chipRow}>
          <Chip label="Tous" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Or & Platine" icon="medal-outline" selected={filter === 'gold'} onPress={() => setFilter('gold')} />
          <Chip label="Inactifs" selected={filter === 'inactive'} onPress={() => setFilter('inactive')} />
        </View>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS !== 'web'}
          ListEmptyComponent={<EmptyState icon="people-outline" title="Aucun client" message="Aucun client ne correspond à cette recherche." compact />}
          renderItem={({ item, index }) => {
            const spend = spendByCustomer.get(item.id);
            return (
              <Animated.View
                entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}
                layout={LinearTransition.springify().damping(20)}
              >
                <PressableScale
                  onPress={() => setSelected(item)}
                  scaleTo={0.985}
                  accessibilityLabel={item.fullName}
                  style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <Avatar name={item.fullName} size={44} status={item.active ? 'online' : 'offline'} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text variant="subhead" weight="semibold" numberOfLines={1}>
                      {item.fullName}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {item.email}
                    </Text>
                    <View style={styles.tagRow}>
                      <Badge label={TIER_LABEL[item.loyaltyTier]} tone={item.loyaltyTier === 'platinum' || item.loyaltyTier === 'gold' ? 'primary' : 'neutral'} />
                      <Text variant="caption" color="muted">
                        {formatNumber(item.loyaltyPoints)} pts
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text variant="subhead" weight="extrabold">
                      {formatMoney(spend?.total ?? 0, { compact: true, showDecimals: false })}
                    </Text>
                    <Text variant="caption" color="muted">
                      {spend?.count ?? 0} cmd
                    </Text>
                  </View>
                </PressableScale>
              </Animated.View>
            );
          }}
        />
      </ContentWidth>

      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName}
        subtitle={selected?.email}
      >
        {selected && (
          <>
            <View style={styles.detailRow}>
              <Avatar name={selected.fullName} size={56} />
              <View style={{ flex: 1, gap: 3 }}>
                <Badge label={TIER_LABEL[selected.loyaltyTier]} tone="primary" icon="medal-outline" />
                <Text variant="caption" color="secondary">
                  Client depuis le {formatDate(selected.createdAt)}
                </Text>
                <Text variant="caption" color="muted">
                  Dernière activité {selected.lastActiveAt ? formatRelative(selected.lastActiveAt) : '—'}
                </Text>
              </View>
            </View>

            <View style={styles.statRow}>
              <StatTile label="Commandes" value={String(selectedOrders.length)} icon="receipt-outline" style={{ flex: 1 }} />
              <StatTile
                label="Total dépensé"
                value={formatMoney(spendByCustomer.get(selected.id)?.total ?? 0, { compact: true, showDecimals: false })}
                icon="cash-outline"
                tone="success"
                style={{ flex: 1 }}
              />
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Coordonnées
              </Text>
              <DetailLine icon="mail-outline" value={selected.email} />
              {selected.phone && <DetailLine icon="call-outline" value={selected.phone} />}
              <DetailLine icon="gift-outline" value={`${formatNumber(selected.loyaltyPoints)} points fidélité`} />
            </View>

            {selectedOrders.length > 0 && (
              <View style={{ gap: spacing.sm }}>
                <Text variant="footnote" weight="bold" uppercase color="secondary">
                  Dernières commandes
                </Text>
                {selectedOrders.slice(0, 5).map((order) => (
                  <View key={order.id} style={styles.orderLine}>
                    <Text variant="callout" style={{ flex: 1 }} numberOfLines={1}>
                      {order.reference}
                    </Text>
                    <Text variant="caption" color="muted">
                      {formatDate(order.createdAt, 'short')}
                    </Text>
                    <Text variant="callout" weight="semibold">
                      {formatMoney(order.total)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function DetailLine({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.detailLine}>
      <Ionicons name={icon} size={16} color={theme.colors.textMuted} />
      <Text variant="callout" style={{ flex: 1 }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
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
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing['5xl'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  detailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
