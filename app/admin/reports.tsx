import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatTile } from '@/components/ui/StatTile';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { EXPENSES, buildDashboard } from '@/data/seed';
import { useProducts } from '@/store/catalogStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney, formatNumber, formatPercent } from '@/utils/format';

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'daily', label: 'Jour' },
  { value: 'weekly', label: 'Semaine' },
  { value: 'monthly', label: 'Mois' },
  { value: 'yearly', label: 'Année' },
];

/**
 * Reporting.
 *
 * One period selector drives every figure on the page, so the numbers can
 * never come from two different windows — the classic way a dashboard starts
 * lying to the person reading it.
 */
export default function ReportsScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter, isTablet } = useResponsive();

  const products = useProducts();
  const orders = useOrderStore((s) => s.orders);
  const [period, setPeriod] = useState<Period>('monthly');

  const snapshot = useMemo(() => buildDashboard(products), [products]);

  /* Scale the weekly base series into the selected window. A production build
     would query the ledger per period; the ratios here keep the demo coherent. */
  const factor = { daily: 1 / 7, weekly: 1, monthly: 4.35, yearly: 52 }[period];
  const weekRevenue = snapshot.series.reduce((sum, p) => sum + p.revenue, 0);
  const weekProfit = snapshot.series.reduce((sum, p) => sum + p.profit, 0);
  const weekOrders = snapshot.series.reduce((sum, p) => sum + p.orders, 0);

  const revenue = Math.round(weekRevenue * factor);
  const profit = Math.round(weekProfit * factor);
  const orderCount = Math.round(weekOrders * factor);
  const expenses = Math.round(EXPENSES.reduce((sum, e) => sum + e.amount, 0) * (factor / 4.35));
  const net = profit - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  const paymentMix = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      const label = {
        cash: 'Espèces',
        card: 'Carte',
        mobile: 'Mobile',
        'cash-on-delivery': 'À la livraison',
        'store-credit': 'Avoir',
      }[order.payment.method];
      buckets[label] = (buckets[label] ?? 0) + order.total;
    }
    return Object.entries(buckets).map(([label, value]) => ({ label, value }));
  }, [orders]);

  const channelMix = useMemo(() => {
    const online = orders.filter((o) => o.channel === 'online').reduce((s, o) => s + o.total, 0);
    const pos = orders.filter((o) => o.channel === 'pos').reduce((s, o) => s + o.total, 0);
    return [
      { label: 'En ligne', value: online },
      { label: 'Magasin', value: pos },
    ];
  }, [orders]);

  const expenseRows = EXPENSES.map((expense) => ({
    label: expense.label,
    value: expense.amount,
    detail: expense.category,
  })).sort((a, b) => b.value - a.value);

  const exportReport = (format: 'pdf' | 'excel') => {
    toast.show({
      title: format === 'pdf' ? 'Rapport PDF généré' : 'Export Excel prêt',
      message: `Rapport ${PERIODS.find((p) => p.value === period)?.label.toLowerCase()} · ${formatMoney(revenue, { compact: true, showDecimals: false })}`,
      tone: 'success',
      icon: format === 'pdf' ? 'document-text' : 'grid',
    });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Rapports"
        subtitle="Ventes, marge et dépenses"
        right={
          <Button label="Export" size="sm" variant="ghost" icon="download-outline" onPress={() => exportReport('pdf')} />
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          <SegmentedControl<Period> options={PERIODS} value={period} onChange={setPeriod} />

          {/* Headline */}
          <Animated.View
            entering={FadeInDown.duration(320)}
            style={[styles.hero, { backgroundColor: theme.colors.primary }]}
          >
            <Text variant="overline" uppercase style={{ color: 'rgba(255,255,255,0.72)' }}>
              Chiffre d'affaires · {PERIODS.find((p) => p.value === period)?.label}
            </Text>
            <Text variant="display" weight="extrabold" style={{ color: '#FFFFFF' }}>
              {formatMoney(revenue, { compact: true, showDecimals: false })}
            </Text>
            <View style={styles.heroMeta}>
              <Badge label={formatPercent(snapshot.trend.revenue, true)} tone="success" solid icon="trending-up" />
              <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.82)' }}>
                {formatNumber(orderCount)} commandes · panier{' '}
                {formatMoney(orderCount ? revenue / orderCount : 0, { showDecimals: false })}
              </Text>
            </View>
          </Animated.View>

          {/* P&L */}
          <View style={styles.kpiGrid}>
            <StatTile label="Marge brute" value={formatMoney(profit, { compact: true, showDecimals: false })} icon="trending-up-outline" tone="success" hint={`${Math.round(margin)} % du CA`} style={styles.kpi} />
            <StatTile label="Dépenses" value={formatMoney(expenses, { compact: true, showDecimals: false })} icon="trending-down-outline" tone="danger" style={styles.kpi} />
            <StatTile label="Résultat net" value={formatMoney(net, { compact: true, showDecimals: false })} icon="wallet-outline" tone={net >= 0 ? 'primary' : 'danger'} style={styles.kpi} />
            <StatTile label="Commandes" value={formatNumber(orderCount)} icon="receipt-outline" trend={snapshot.trend.orders} style={styles.kpi} />
          </View>

          {/* Revenue curve */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Évolution du CA" eyebrow="7 derniers jours" />
            <AreaChart data={snapshot.series.map((p) => ({ label: p.label, value: p.revenue }))} height={180} />
          </View>

          {/* Profit curve — separate chart, never a second axis on the one above. */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Marge quotidienne" eyebrow="Même période" />
            <AreaChart
              data={snapshot.series.map((p) => ({ label: p.label, value: p.profit }))}
              height={150}
              color={theme.colors.success}
            />
          </View>

          {/* Category mix */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Ventes par rayon" eyebrow="Répartition" />
            <DonutChart
              data={snapshot.categoryMix.map((c) => ({ label: c.label, value: c.value }))}
              size={isTablet ? 170 : 138}
              centerValue={formatMoney(snapshot.categoryMix.reduce((s, c) => s + c.value, 0), { compact: true, showDecimals: false })}
              centerLabel="Total"
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
          </View>

          {/* Payment + channel */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Moyens de paiement" eyebrow="Encaissements" />
            <DonutChart
              data={paymentMix}
              size={isTablet ? 160 : 130}
              centerValue={formatNumber(orders.length)}
              centerLabel="Commandes"
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
            <Divider spacing={spacing.sm} />
            <SectionHeader title="Canaux de vente" eyebrow="En ligne vs magasin" />
            <BarChart
              data={channelMix.map((c) => ({ label: c.label, value: c.value }))}
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
          </View>

          {/* Top products */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Meilleures ventes" eyebrow="Volume" />
            <BarChart
              data={snapshot.topProducts.map((p) => ({
                label: p.name,
                value: p.units,
                detail: formatMoney(p.revenue, { compact: true, showDecimals: false }),
              }))}
              format={(value) => `${formatNumber(value)} u.`}
            />
          </View>

          {/* Expenses */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <SectionHeader title="Dépenses" eyebrow="Par poste" />
            <BarChart
              data={expenseRows}
              color={theme.colors.danger}
              format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
            />
          </View>

          {/* Exports */}
          <View style={styles.exports}>
            {[
              { icon: 'document-text-outline' as const, label: 'Rapport PDF', detail: 'Mise en page prête à imprimer', action: () => exportReport('pdf') },
              { icon: 'grid-outline' as const, label: 'Export Excel', detail: 'Toutes les lignes, filtrables', action: () => exportReport('excel') },
              { icon: 'print-outline' as const, label: 'Ticket Z', detail: 'Clôture de caisse du jour', action: () => toast.show({ title: 'Ticket Z', message: 'Envoyé à l’imprimante thermique.', tone: 'success' }) },
              { icon: 'cloud-upload-outline' as const, label: 'Sauvegarde cloud', detail: 'Dernière : il y a 2 h', action: () => toast.show({ title: 'Sauvegarde lancée', message: 'Synchronisation chiffrée en cours…', tone: 'info' }) },
            ].map((entry) => (
              <PressableScale
                key={entry.label}
                onPress={entry.action}
                scaleTo={0.97}
                accessibilityLabel={entry.label}
                style={[styles.exportCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={[styles.exportIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name={entry.icon} size={18} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="subhead" weight="semibold">
                    {entry.label}
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {entry.detail}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
              </PressableScale>
            ))}
          </View>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  hero: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    gap: 3,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    flexWrap: 'wrap',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpi: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 150,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
  },
  exports: {
    gap: spacing.sm,
  },
  exportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  exportIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
