import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { ContentWidth, Screen } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatTile } from '@/components/ui/StatTile';
import { StatTileSkeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { buildDashboard, STORES } from '@/data/seed';
import { stockStateOf } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useOrderStore } from '@/store/orderStore';
import { useSyncStore } from '@/store/syncStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatNumber, formatRelative } from '@/utils/format';

type Period = 'day' | 'week' | 'month' | 'year';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'day', label: 'Jour' },
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'year', label: 'Année' },
];

/**
 * Real-time operations dashboard.
 *
 * Reads as a newspaper front page: the money numbers first, then what needs a
 * decision (ruptures, commandes en attente), then the shape of the business
 * (courbe, mix, top ventes), then the log. Anything requiring more than a
 * glance lives one tap deeper.
 */
export default function DashboardScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gutter, isTablet } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const activeStoreId = useAuthStore((s) => s.activeStoreId);
  const setActiveStore = useAuthStore((s) => s.setActiveStore);
  const products = useProducts();
  const orders = useOrderStore((s) => s.orders);
  const refreshing = useCatalogStore((s) => s.refreshing);
  const refresh = useCatalogStore((s) => s.refresh);
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
  const queued = useSyncStore((s) => s.queue.length);

  const [period, setPeriod] = useState<Period>('week');

  const snapshot = useMemo(() => buildDashboard(products), [products]);

  const outOfStock = products.filter((p) => stockStateOf(p) === 'out-of-stock');
  const lowStock = products.filter((p) => stockStateOf(p) === 'low-stock');
  const pendingOrders = orders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status));

  /* The KPI row reads a different slice per period; the series stays weekly
     because a 365-point sparkline says nothing at this size. */
  const headline = {
    day: { revenue: snapshot.revenueToday, label: "Chiffre d'affaires du jour", orders: snapshot.ordersToday },
    week: { revenue: snapshot.series.reduce((s, p) => s + p.revenue, 0), label: 'CA de la semaine', orders: snapshot.series.reduce((s, p) => s + p.orders, 0) },
    month: { revenue: snapshot.revenueMonth, label: 'CA du mois', orders: snapshot.ordersToday * 30 },
    year: { revenue: snapshot.revenueYear, label: 'CA annuel', orders: snapshot.ordersToday * 330 },
  }[period];

  const store = STORES.find((s) => s.id === activeStoreId) ?? STORES[0];
  const sparkline = snapshot.series.map((p) => p.revenue);

  return (
    <Screen>
      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['5xl'] },
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.colors.primary} />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="muted" uppercase>
                Back-office · {user?.fullName.split(' ')[0]}
              </Text>
              <Text variant="display">Tableau de bord</Text>
            </View>
            <IconButton
              icon="storefront-outline"
              variant="filled"
              accessibilityLabel="Changer de magasin"
              onPress={() => {
                const index = STORES.findIndex((s) => s.id === store.id);
                setActiveStore(STORES[(index + 1) % STORES.length].id);
              }}
            />
            <IconButton
              icon="settings-outline"
              variant="filled"
              accessibilityLabel="Réglages"
              onPress={() => router.push('/admin/settings')}
            />
          </View>

          {/* Store + sync strip */}
          <View style={[styles.strip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Ionicons name="location-outline" size={15} color={theme.colors.primary} />
            <Text variant="caption" weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
              {store.name} · {store.city}
            </Text>
            <Badge
              label={queued > 0 ? `${queued} en attente` : lastSyncAt ? `Sync ${formatRelative(lastSyncAt)}` : 'Sync à jour'}
              tone={queued > 0 ? 'warning' : 'success'}
              icon={queued > 0 ? 'cloud-upload-outline' : 'cloud-done-outline'}
            />
          </View>

          <SegmentedControl<Period> options={PERIODS} value={period} onChange={setPeriod} size="sm" />

          {/* KPI grid */}
          <View style={styles.kpiGrid}>
            {refreshing ? (
              <>
                <View style={[styles.kpiCell, styles.kpiSkeleton, { borderColor: theme.colors.border }]}>
                  <StatTileSkeleton />
                </View>
                <View style={[styles.kpiCell, styles.kpiSkeleton, { borderColor: theme.colors.border }]}>
                  <StatTileSkeleton />
                </View>
              </>
            ) : (
              <>
                <StatTile
                  label={headline.label}
                  value={formatMoney(headline.revenue, { compact: true, showDecimals: false })}
                  icon="trending-up-outline"
                  trend={snapshot.trend.revenue}
                  tone="primary"
                  sparkline={sparkline}
                  hint={`${formatNumber(headline.orders)} commandes`}
                  style={styles.kpiCell}
                  onPress={() => router.push('/admin/reports')}
                />
                <StatTile
                  label="Bénéfice du mois"
                  value={formatMoney(snapshot.profitMonth, { compact: true, showDecimals: false })}
                  icon="wallet-outline"
                  trend={9.4}
                  tone="success"
                  hint={`Marge ${Math.round((snapshot.profitMonth / snapshot.revenueMonth) * 100)} %`}
                  style={styles.kpiCell}
                  onPress={() => router.push('/admin/reports')}
                />
                <StatTile
                  label="Panier moyen"
                  value={formatMoney(snapshot.averageBasket, { showDecimals: false })}
                  icon="bag-handle-outline"
                  trend={snapshot.trend.basket}
                  style={styles.kpiCell}
                />
                <StatTile
                  label="Commandes en attente"
                  value={formatNumber(pendingOrders.length)}
                  icon="hourglass-outline"
                  tone={pendingOrders.length > 8 ? 'warning' : 'default'}
                  hint={`${snapshot.deliveriesActive} livraisons actives`}
                  style={styles.kpiCell}
                  onPress={() => router.push('/(admin)/orders')}
                />
                <StatTile
                  label="Ruptures de stock"
                  value={formatNumber(outOfStock.length)}
                  icon="alert-circle-outline"
                  tone={outOfStock.length > 0 ? 'danger' : 'success'}
                  trend={outOfStock.length > 0 ? 14 : 0}
                  invertTrend
                  hint={`${lowStock.length} en stock faible`}
                  style={styles.kpiCell}
                  onPress={() => router.push('/(admin)/stock')}
                />
                <StatTile
                  label="Nouveaux clients"
                  value={formatNumber(snapshot.customersNew)}
                  icon="people-outline"
                  trend={snapshot.trend.customers}
                  tone="primary"
                  style={styles.kpiCell}
                  onPress={() => router.push('/admin/customers')}
                />
              </>
            )}
          </View>

          {/* Alerts */}
          {(outOfStock.length > 0 || lowStock.length > 0) && (
            <Animated.View
              entering={FadeInDown.duration(320)}
              style={[styles.alert, { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger }]}
            >
              <Ionicons name="warning-outline" size={20} color={theme.colors.danger} />
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="bold" color="danger">
                  {outOfStock.length} rupture(s) · {lowStock.length} stock faible
                </Text>
                <Text variant="caption" color="secondary" numberOfLines={2}>
                  {[...outOfStock, ...lowStock]
                    .slice(0, 3)
                    .map((p) => p.name)
                    .join(' · ')}
                </Text>
              </View>
              <Button label="Traiter" size="sm" variant="danger" onPress={() => router.push('/(admin)/stock')} />
            </Animated.View>
          )}

          {/* Revenue chart */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader
              title="Chiffre d'affaires"
              eyebrow="7 derniers jours"
              actionLabel="Rapports"
              onAction={() => router.push('/admin/reports')}
            />
            <AreaChart
              data={snapshot.series.map((p) => ({ label: p.label, value: p.revenue }))}
              height={172}
            />
          </View>

          {/* Category mix */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Répartition des ventes" eyebrow="Par rayon" />
            <DonutChart
              data={snapshot.categoryMix.map((entry) => ({ label: entry.label, value: entry.value }))}
              size={isTablet ? 170 : 142}
              centerValue={formatMoney(
                snapshot.categoryMix.reduce((sum, e) => sum + e.value, 0),
                { compact: true, showDecimals: false },
              )}
              centerLabel="Total"
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
          </View>

          {/* Top products */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader
              title="Produits les plus vendus"
              eyebrow="Toutes périodes"
              actionLabel="Catalogue"
              onAction={() => router.push('/(admin)/products')}
            />
            <BarChart
              data={snapshot.topProducts.map((p) => ({
                label: p.name,
                value: p.units,
                detail: formatMoney(p.revenue, { compact: true, showDecimals: false }),
              }))}
              format={(value) => `${formatNumber(value)} u.`}
            />
          </View>

          {/* Quick actions */}
          <View style={styles.actionsGrid}>
            {[
              { icon: 'calculator-outline' as const, label: 'Caisse', href: '/admin/pos' },
              { icon: 'barcode-outline' as const, label: 'Scanner', href: '/scanner' },
              { icon: 'cube-outline' as const, label: 'Entrée stock', href: '/(admin)/stock' },
              { icon: 'document-text-outline' as const, label: 'Rapports', href: '/admin/reports' },
            ].map((action) => (
              <PressableScale
                key={action.label}
                onPress={() => router.push(action.href as never)}
                scaleTo={0.95}
                accessibilityLabel={action.label}
                style={[styles.actionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name={action.icon} size={18} color={theme.colors.primary} />
                </View>
                <Text variant="caption" weight="bold" align="center" numberOfLines={1}>
                  {action.label}
                </Text>
              </PressableScale>
            ))}
          </View>

          {/* Activity */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Activité récente" eyebrow="Temps réel" />
            <View style={{ gap: spacing.lg }}>
              {snapshot.recentActivity.map((entry, index) => {
                const accent = {
                  primary: theme.colors.primary,
                  success: theme.colors.success,
                  warning: theme.colors.warning,
                  danger: theme.colors.danger,
                  info: theme.colors.info,
                }[entry.accent];
                return (
                  <Animated.View
                    key={entry.id}
                    entering={FadeInDown.delay(index * 40).duration(300)}
                    style={styles.activityRow}
                  >
                    <View style={[styles.activityIcon, { backgroundColor: `${accent}1A` }]}>
                      <Ionicons name={entry.icon as never} size={15} color={accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="semibold" numberOfLines={1}>
                        {entry.label}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {entry.detail}
                      </Text>
                    </View>
                    <Text variant="caption" color="muted">
                      {formatRelative(entry.at)}
                    </Text>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCell: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 150,
  },
  kpiSkeleton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    minHeight: 118,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionCard: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
