import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DonutChart } from '@/components/charts/DonutChart';
import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { EXPENSES, STORES } from '@/data/seed';
import { Expense } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, pluralise } from '@/utils/format';

const CATEGORY_META: Record<Expense['category'], { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  loyer: { label: 'Loyer', icon: 'home-outline' },
  salaires: { label: 'Salaires', icon: 'people-outline' },
  fournitures: { label: 'Fournitures', icon: 'cube-outline' },
  transport: { label: 'Transport', icon: 'car-outline' },
  marketing: { label: 'Marketing', icon: 'megaphone-outline' },
  divers: { label: 'Divers', icon: 'ellipsis-horizontal-outline' },
};

/** Operating expenses, grouped by cost centre. */
export default function ExpensesScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter, isTablet } = useResponsive();

  const [expenses, setExpenses] = useState<Expense[]>(EXPENSES);
  const [filter, setFilter] = useState<Expense['category'] | 'all'>('all');
  const [draft, setDraft] = useState<{ label: string; amount: string; category: Expense['category'] } | null>(null);

  const filtered = filter === 'all' ? expenses : expenses.filter((e) => e.category === filter);
  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  const mix = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const expense of expenses) {
      const label = CATEGORY_META[expense.category].label;
      buckets.set(label, (buckets.get(label) ?? 0) + expense.amount);
    }
    return [...buckets.entries()].map(([label, value]) => ({ label, value }));
  }, [expenses]);

  const save = () => {
    if (!draft || !draft.label.trim()) return;
    const amount = Math.round((Number(draft.amount.replace(',', '.')) || 0) * 100);
    if (amount <= 0) return;
    setExpenses((current) => [
      {
        id: `exp-${Date.now()}`,
        label: draft.label.trim(),
        category: draft.category,
        amount,
        paidAt: new Date().toISOString(),
        storeId: STORES[0].id,
      },
      ...current,
    ]);
    toast.show({ title: 'Dépense enregistrée', message: `${draft.label} · ${formatMoney(amount)}`, tone: 'success' });
    setDraft(null);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Dépenses"
        subtitle={pluralise(expenses.length, 'écriture')}
        right={
          <Button
            label="Ajouter"
            size="sm"
            variant="ghost"
            icon="add"
            onPress={() => setDraft({ label: '', amount: '', category: 'divers' })}
          />
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ gap: spacing.md, marginBottom: spacing.sm }}>
              <View style={styles.statRow}>
                <StatTile label="Total période" value={formatMoney(total, { compact: true, showDecimals: false })} icon="trending-down-outline" tone="danger" style={{ flex: 1 }} />
                <StatTile label="Postes" value={String(mix.length)} icon="pie-chart-outline" style={{ flex: 1 }} />
              </View>

              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text variant="overline" color="muted" uppercase>
                  Répartition par poste
                </Text>
                <DonutChart
                  data={mix}
                  size={isTablet ? 160 : 130}
                  centerValue={formatMoney(expenses.reduce((s, e) => s + e.amount, 0), { compact: true, showDecimals: false })}
                  centerLabel="Total"
                  format={(value) => formatMoney(value, { compact: true, showDecimals: false })}
                />
              </View>

              <View style={styles.chipRow}>
                <Chip label="Tous" selected={filter === 'all'} onPress={() => setFilter('all')} />
                {(Object.keys(CATEGORY_META) as Expense['category'][]).map((category) => (
                  <Chip
                    key={category}
                    label={CATEGORY_META[category].label}
                    icon={CATEGORY_META[category].icon}
                    selected={filter === category}
                    onPress={() => setFilter(category)}
                  />
                ))}
              </View>
            </View>
          }
          renderItem={({ item, index }) => {
            const meta = CATEGORY_META[item.category];
            const store = STORES.find((s) => s.id === item.storeId);
            return (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}>
                <View style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={[styles.icon, { backgroundColor: theme.colors.dangerSoft }]}>
                    <Ionicons name={meta.icon} size={17} color={theme.colors.danger} />
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text variant="subhead" weight="semibold" numberOfLines={1}>
                      {item.label}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {formatDate(item.paidAt)} · {store?.city ?? '—'}
                    </Text>
                    {item.note && (
                      <Text variant="caption" color="secondary" numberOfLines={1}>
                        {item.note}
                      </Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 3 }}>
                    <Text variant="subhead" weight="extrabold" color="danger">
                      −{formatMoney(item.amount, { compact: true, showDecimals: false })}
                    </Text>
                    <Badge label={meta.label} tone="neutral" />
                  </View>
                </View>
              </Animated.View>
            );
          }}
        />
      </ContentWidth>

      <Sheet
        visible={Boolean(draft)}
        onClose={() => setDraft(null)}
        title="Nouvelle dépense"
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button label="Annuler" variant="secondary" onPress={() => setDraft(null)} style={{ flex: 1 }} />
            <Button label="Enregistrer" onPress={save} style={{ flex: 1.4 }} />
          </View>
        }
      >
        {draft && (
          <>
            <Input
              label="Libellé"
              value={draft.label}
              onChangeText={(label) => setDraft({ ...draft, label })}
              placeholder="Loyer mars, facture électricité…"
              icon="document-text-outline"
            />
            <Input
              label="Montant (DH)"
              value={draft.amount}
              onChangeText={(amount) => setDraft({ ...draft, amount })}
              keyboardType="decimal-pad"
              icon="cash-outline"
              size="lg"
            />
            <View style={{ gap: spacing.md }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Poste
              </Text>
              <View style={styles.chipRow}>
                {(Object.keys(CATEGORY_META) as Expense['category'][]).map((category) => (
                  <Chip
                    key={category}
                    label={CATEGORY_META[category].label}
                    icon={CATEGORY_META[category].icon}
                    selected={draft.category === category}
                    onPress={() => setDraft({ ...draft, category })}
                  />
                ))}
              </View>
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing['5xl'],
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
