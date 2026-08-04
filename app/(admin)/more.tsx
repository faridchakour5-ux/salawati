import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { EXPENSES, PURCHASE_ORDERS, STORES, SUPPLIERS } from '@/data/seed';
import { Permission } from '@/domain/models';
import { ROLE_LABELS, can } from '@/domain/permissions';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatMoney } from '@/utils/format';

interface Entry {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  detail: string;
  href: string;
  permission: Permission;
  accent?: string;
}

const SECTIONS: { title: string; entries: Entry[] }[] = [
  {
    title: 'Vente',
    entries: [
      { icon: 'calculator-outline', label: 'Caisse (POS)', detail: 'Encaisser une vente en magasin', href: '/admin/pos', permission: 'pos.sell' },
      { icon: 'bicycle-outline', label: 'Livraisons', detail: 'Tournées et suivi des colis', href: '/admin/deliveries', permission: 'order.read' },
      { icon: 'people-outline', label: 'Clients', detail: 'Fiches, historique et fidélité', href: '/admin/customers', permission: 'customer.read' },
    ],
  },
  {
    title: 'Approvisionnement',
    entries: [
      { icon: 'business-outline', label: 'Fournisseurs', detail: 'Contacts, délais et soldes', href: '/admin/suppliers', permission: 'supplier.manage' },
      { icon: 'cart-outline', label: 'Commandes fournisseurs', detail: 'Réassorts et réceptions', href: '/admin/purchases', permission: 'purchase.manage' },
      { icon: 'card-outline', label: 'Dépenses', detail: 'Loyer, salaires, charges', href: '/admin/expenses', permission: 'expense.manage' },
    ],
  },
  {
    title: 'Pilotage',
    entries: [
      { icon: 'bar-chart-outline', label: 'Rapports', detail: 'Quotidien, mensuel, annuel · PDF & Excel', href: '/admin/reports', permission: 'report.view' },
      { icon: 'storefront-outline', label: 'Magasins', detail: 'Multi-boutique et transferts', href: '/admin/stores', permission: 'store.manage' },
      { icon: 'id-card-outline', label: 'Employés & rôles', detail: 'Permissions et accès', href: '/admin/employees', permission: 'employee.manage' },
      { icon: 'settings-outline', label: 'Réglages', detail: 'Impression, sauvegarde, TVA', href: '/admin/settings', permission: 'settings.manage' },
    ],
  },
];

/**
 * Back-office index.
 *
 * Entries the signed-in role cannot use are shown disabled rather than hidden:
 * a caissier who taps “Rapports” learns the feature exists and who to ask,
 * instead of concluding the app cannot do it.
 */
export default function AdminMoreScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const orders = useOrderStore((s) => s.orders);

  const monthExpenses = EXPENSES.reduce((sum, e) => sum + e.amount, 0);
  const supplierBalance = SUPPLIERS.reduce((sum, s) => sum + s.balance, 0);
  const openPurchases = PURCHASE_ORDERS.filter((p) => p.status !== 'received' && p.status !== 'cancelled').length;

  return (
    <Screen>
      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] },
          ]}
        >
          <Text variant="display">Gestion</Text>

          {/* Operator card */}
          {user && (
            <Animated.View
              entering={FadeInDown.duration(320)}
              style={[styles.operator, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Avatar name={user.fullName} size={48} status="online" />
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="bold" numberOfLines={1}>
                  {user.fullName}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
              <Badge label={ROLE_LABELS[user.role]} tone="primary" />
            </Animated.View>
          )}

          {/* Money snapshot */}
          <View style={styles.snapshot}>
            <SnapshotCell label="Dépenses du mois" value={formatMoney(monthExpenses, { compact: true, showDecimals: false })} icon="trending-down-outline" tone={theme.colors.danger} />
            <SnapshotCell label="Dû fournisseurs" value={formatMoney(supplierBalance, { compact: true, showDecimals: false })} icon="business-outline" tone={theme.colors.warning} />
            <SnapshotCell label="Réassorts ouverts" value={String(openPurchases)} icon="cart-outline" tone={theme.colors.primary} />
            <SnapshotCell label="Magasins" value={String(STORES.length)} icon="storefront-outline" tone={theme.colors.info} />
          </View>

          {SECTIONS.map((section, sectionIndex) => (
            <View key={section.title} style={styles.section}>
              <Text variant="overline" color="muted" uppercase>
                {section.title}
              </Text>
              <View style={[styles.group, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                {section.entries.map((entry, index) => {
                  const allowed = can(user?.role, entry.permission);
                  return (
                    <Animated.View
                      key={entry.href}
                      entering={FadeInDown.delay((sectionIndex * 3 + index) * 30).duration(280)}
                    >
                      <PressableScale
                        onPress={() => allowed && router.push(entry.href as never)}
                        disabled={!allowed}
                        scaleTo={0.99}
                        accessibilityLabel={entry.label}
                        accessibilityHint={allowed ? entry.detail : 'Accès non autorisé pour votre rôle'}
                        style={[
                          styles.entry,
                          index < section.entries.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth * 2,
                            borderBottomColor: theme.colors.divider,
                          },
                        ]}
                      >
                        <View style={[styles.entryIcon, { backgroundColor: theme.colors.surfaceAlt }]}>
                          <Ionicons
                            name={entry.icon}
                            size={18}
                            color={allowed ? theme.colors.primary : theme.colors.textMuted}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text variant="subhead" weight="semibold" color={allowed ? 'default' : 'muted'}>
                            {entry.label}
                          </Text>
                          <Text variant="caption" color="muted" numberOfLines={1}>
                            {entry.detail}
                          </Text>
                        </View>
                        {allowed ? (
                          <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
                        ) : (
                          <Ionicons name="lock-closed" size={15} color={theme.colors.textMuted} />
                        )}
                      </PressableScale>
                    </Animated.View>
                  );
                })}
              </View>
            </View>
          ))}

          <Button
            label="Vue client"
            variant="secondary"
            icon="storefront-outline"
            fullWidth
            onPress={() => router.replace('/(shop)')}
          />
          <Button
            label="Se déconnecter"
            variant="danger"
            icon="log-out-outline"
            fullWidth
            onPress={() => {
              signOut();
              router.replace('/(shop)');
            }}
          />

          <Text variant="caption" color="muted" align="center">
            {orders.length} commandes archivées · Salawati ERP v1.0.0
          </Text>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

function SnapshotCell({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.snapshotCell, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Ionicons name={icon} size={16} color={tone} />
      <Text variant="title3" weight="extrabold" numberOfLines={1}>
        {value}
      </Text>
      <Text variant="caption" color="muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
  },
  operator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  snapshot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  snapshotCell: {
    flexGrow: 1,
    flexBasis: '46%',
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  section: {
    gap: spacing.md,
  },
  group: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingHorizontal: spacing.lg,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  entryIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
