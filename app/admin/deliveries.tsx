import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge, BadgeTone, Chip } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { Delivery } from '@/domain/models';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, pluralise } from '@/utils/format';

const STATUS: Record<Delivery['status'], { label: string; tone: BadgeTone; icon: keyof typeof Ionicons.glyphMap }> = {
  preparing: { label: 'En préparation', tone: 'warning', icon: 'cube-outline' },
  'in-transit': { label: 'En route', tone: 'primary', icon: 'bicycle-outline' },
  delivered: { label: 'Livrée', tone: 'success', icon: 'checkmark-done-outline' },
  failed: { label: 'Échec', tone: 'danger', icon: 'close-circle-outline' },
};

/** Delivery board: what is on the road, with whom, and for when. */
export default function DeliveriesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { gutter } = useResponsive();

  const deliveries = useOrderStore((s) => s.deliveries);
  const [filter, setFilter] = useState<Delivery['status'] | 'all'>('all');

  const results = filter === 'all' ? deliveries : deliveries.filter((d) => d.status === filter);
  const active = deliveries.filter((d) => d.status !== 'delivered').length;

  return (
    <Screen>
      <ScreenHeader title="Livraisons" subtitle={pluralise(deliveries.length, 'expédition')} />

      <View style={[styles.toolbar, { paddingHorizontal: gutter }]}>
        <View style={styles.statRow}>
          <StatTile label="En cours" value={String(active)} icon="bicycle-outline" tone="primary" style={{ flex: 1 }} />
          <StatTile
            label="Livrées"
            value={String(deliveries.filter((d) => d.status === 'delivered').length)}
            icon="checkmark-done-outline"
            tone="success"
            style={{ flex: 1 }}
          />
        </View>
        <View style={styles.chipRow}>
          <Chip label="Toutes" selected={filter === 'all'} onPress={() => setFilter('all')} />
          {(Object.keys(STATUS) as Delivery['status'][]).map((status) => (
            <Chip
              key={status}
              label={STATUS[status].label}
              icon={STATUS[status].icon}
              selected={filter === status}
              onPress={() => setFilter(status)}
            />
          ))}
        </View>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="bicycle-outline" title="Aucune livraison" message="Aucune expédition dans ce filtre." compact />
          }
          renderItem={({ item, index }) => {
            const meta = STATUS[item.status];
            const tone = {
              warning: theme.colors.warning,
              primary: theme.colors.primary,
              success: theme.colors.success,
              danger: theme.colors.danger,
              neutral: theme.colors.textSecondary,
              sale: theme.colors.sale,
              info: theme.colors.info,
            }[meta.tone];

            return (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}>
                <PressableScale
                  onPress={() => router.push(`/orders/${item.orderId}`)}
                  scaleTo={0.985}
                  accessibilityLabel={`Livraison ${item.orderReference} vers ${item.city}`}
                  style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <View style={styles.head}>
                    <View style={[styles.icon, { backgroundColor: `${tone}1A` }]}>
                      <Ionicons name={meta.icon} size={18} color={tone} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="bold">
                        {item.orderReference}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {item.carrier} · {item.trackingNumber}
                      </Text>
                    </View>
                    <Badge label={meta.label} tone={meta.tone} />
                  </View>

                  <View style={styles.meta}>
                    <MetaLine icon="location-outline" value={item.city} />
                    <MetaLine icon="person-outline" value={item.driver} />
                    <MetaLine
                      icon="calendar-outline"
                      value={
                        item.deliveredAt
                          ? `Livrée le ${formatDate(item.deliveredAt, 'short')}`
                          : `Prévue le ${formatDate(item.scheduledFor, 'short')}`
                      }
                    />
                  </View>
                </PressableScale>
              </Animated.View>
            );
          }}
        />
      </ContentWidth>
    </Screen>
  );
}

function MetaLine({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.metaLine}>
      <Ionicons name={icon} size={13} color={theme.colors.textMuted} />
      <Text variant="caption" color="secondary" numberOfLines={1}>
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
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing['5xl'],
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
