import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BarChart } from '@/components/charts/BarChart';
import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { EMPLOYEES, STORES } from '@/data/seed';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatNumber, pluralise } from '@/utils/format';

/**
 * Multi-store management.
 *
 * The active store drives every write in the back office — stock movements,
 * sales, inventories — so switching it is a deliberate, visible action rather
 * than a setting buried three levels deep.
 */
export default function StoresScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter } = useResponsive();

  const activeStoreId = useAuthStore((s) => s.activeStoreId);
  const setActiveStore = useAuthStore((s) => s.setActiveStore);
  const orders = useOrderStore((s) => s.orders);

  const revenueByStore = STORES.map((store) => ({
    label: store.city,
    value: orders
      .filter((o) => o.storeId === store.id && o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0),
    detail: pluralise(orders.filter((o) => o.storeId === store.id).length, 'commande'),
  }));

  return (
    <Screen>
      <ScreenHeader title="Magasins" subtitle={pluralise(STORES.length, 'point de vente')} />

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          {STORES.map((store, index) => {
            const active = store.id === activeStoreId;
            const staff = EMPLOYEES.filter((e) => e.storeId === store.id);
            const storeOrders = orders.filter((o) => o.storeId === store.id && o.status !== 'cancelled');
            const revenue = storeOrders.reduce((sum, o) => sum + o.total, 0);

            return (
              <Animated.View key={store.id} entering={FadeInDown.delay(index * 60).duration(320)}>
                <PressableScale
                  onPress={() => {
                    setActiveStore(store.id);
                    toast.show({
                      title: 'Magasin actif',
                      message: `${store.name} · toutes les écritures y seront rattachées.`,
                      tone: 'success',
                      icon: 'storefront',
                    });
                  }}
                  scaleTo={0.985}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={store.name}
                  style={[
                    styles.card,
                    {
                      backgroundColor: active ? theme.colors.primarySoft : theme.colors.surface,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.cardHead}>
                    <View style={[styles.icon, { backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt }]}>
                      <Ionicons
                        name="storefront"
                        size={19}
                        color={active ? theme.colors.onPrimary : theme.colors.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="bold" numberOfLines={1}>
                        {store.name}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {store.address} · {store.city}
                      </Text>
                    </View>
                    {store.isPrimary && <Badge label="Siège" tone="primary" />}
                    {active && <Badge label="Actif" tone="success" icon="checkmark-circle" />}
                  </View>

                  <View style={styles.metrics}>
                    <Metric label="Chiffre d'affaires" value={formatMoney(revenue, { compact: true, showDecimals: false })} />
                    <Metric label="Commandes" value={formatNumber(storeOrders.length)} />
                    <Metric label="Équipe" value={formatNumber(staff.length)} />
                  </View>

                  <View style={styles.footRow}>
                    <Ionicons name="time-outline" size={14} color={theme.colors.textMuted} />
                    <Text variant="caption" color="muted" style={{ flex: 1 }}>
                      {store.openingHours}
                    </Text>
                    <Ionicons name="call-outline" size={14} color={theme.colors.textMuted} />
                    <Text variant="caption" color="muted">
                      {store.phone}
                    </Text>
                  </View>
                </PressableScale>
              </Animated.View>
            );
          })}

          <View style={[styles.chartCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Performance par magasin" eyebrow="Toutes périodes" />
            <BarChart
              data={revenueByStore}
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
          </View>

          <Button
            label="Ajouter un magasin"
            variant="secondary"
            icon="add-circle-outline"
            fullWidth
            onPress={() =>
              toast.show({
                title: 'Nouveau magasin',
                message: 'Le stock et les employés seront rattachés au nouveau point de vente.',
                tone: 'info',
              })
            }
          />
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text variant="subhead" weight="extrabold">
        {value}
      </Text>
      <Text variant="caption" color="muted" uppercase numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metrics: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  metric: {
    flex: 1,
  },
  footRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chartCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
    marginTop: spacing.md,
  },
});
