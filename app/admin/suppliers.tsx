import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { Rating } from '@/components/ui/Rating';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { PURCHASE_ORDERS, SUPPLIERS } from '@/data/seed';
import { Supplier } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, pluralise } from '@/utils/format';

/** Supplier directory: contacts, lead times and outstanding balances. */
export default function SuppliersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { gutter } = useResponsive();

  const [selected, setSelected] = useState<Supplier | null>(null);

  const balance = SUPPLIERS.reduce((sum, s) => sum + s.balance, 0);
  const openOrders = PURCHASE_ORDERS.filter((p) => p.status !== 'received' && p.status !== 'cancelled');
  const selectedOrders = selected ? PURCHASE_ORDERS.filter((p) => p.supplierId === selected.id) : [];

  return (
    <Screen>
      <ScreenHeader
        title="Fournisseurs"
        subtitle={pluralise(SUPPLIERS.length, 'fournisseur')}
        right={
          <Button
            label="Ajouter"
            size="sm"
            variant="ghost"
            icon="add"
            onPress={() => toast.show({ title: 'Nouveau fournisseur', message: 'Formulaire de création à venir.', tone: 'info' })}
          />
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={SUPPLIERS}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.statRow}>
              <StatTile label="Solde dû" value={formatMoney(balance, { compact: true, showDecimals: false })} icon="business-outline" tone="warning" style={{ flex: 1 }} />
              <StatTile label="Réassorts ouverts" value={String(openOrders.length)} icon="cart-outline" tone="primary" style={{ flex: 1 }} onPress={() => router.push('/admin/purchases')} />
            </View>
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 45).duration(320)}>
              <PressableScale
                onPress={() => setSelected(item)}
                scaleTo={0.985}
                accessibilityLabel={item.name}
                style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={[styles.logo, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="business" size={18} color={theme.colors.primary} />
                </View>

                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="subhead" weight="semibold" numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {item.contactName} · {item.city} · délai {item.leadTimeDays} j
                  </Text>
                  <View style={styles.tagRow}>
                    <Rating value={item.rating} size={11} showValue={false} />
                    <Text variant="caption" color="muted">
                      {pluralise(item.productCount, 'référence')}
                    </Text>
                    {!item.active && <Badge label="Inactif" tone="neutral" />}
                  </View>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text variant="subhead" weight="extrabold" color={item.balance > 0 ? 'warning' : 'success'}>
                    {formatMoney(item.balance, { compact: true, showDecimals: false })}
                  </Text>
                  <Text variant="caption" color="muted" uppercase>
                    solde
                  </Text>
                </View>
              </PressableScale>
            </Animated.View>
          )}
        />
      </ContentWidth>

      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name}
        subtitle={selected ? `${selected.city} · délai ${selected.leadTimeDays} jours` : undefined}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button
              label="Appeler"
              variant="secondary"
              icon="call-outline"
              style={{ flex: 1 }}
              onPress={() => toast.show({ title: 'Appel', message: selected?.phone ?? '', tone: 'info' })}
            />
            <Button
              label="Commander"
              icon="cart-outline"
              style={{ flex: 1.3 }}
              onPress={() => {
                setSelected(null);
                router.push('/admin/purchases');
              }}
            />
          </View>
        }
      >
        {selected && (
          <>
            <View style={{ gap: spacing.sm }}>
              <Line icon="person-outline" value={selected.contactName} />
              <Line icon="mail-outline" value={selected.email} />
              <Line icon="call-outline" value={selected.phone} />
              <Line icon="location-outline" value={selected.city} />
              <Line icon="time-outline" value={`Délai moyen : ${selected.leadTimeDays} jours`} />
            </View>

            <View style={styles.statRow}>
              <StatTile label="Solde dû" value={formatMoney(selected.balance, { compact: true, showDecimals: false })} icon="wallet-outline" tone={selected.balance > 0 ? 'warning' : 'success'} style={{ flex: 1 }} />
              <StatTile label="Références" value={String(selected.productCount)} icon="cube-outline" style={{ flex: 1 }} />
            </View>

            {selectedOrders.length > 0 && (
              <View style={{ gap: spacing.sm }}>
                <Text variant="footnote" weight="bold" uppercase color="secondary">
                  Commandes fournisseur
                </Text>
                {selectedOrders.map((order) => (
                  <View key={order.id} style={styles.poRow}>
                    <View style={{ flex: 1 }}>
                      <Text variant="callout" weight="semibold">
                        {order.reference}
                      </Text>
                      <Text variant="caption" color="muted">
                        attendu le {formatDate(order.expectedAt, 'short')}
                      </Text>
                    </View>
                    <Text variant="callout" weight="semibold">
                      {formatMoney(order.total, { compact: true, showDecimals: false })}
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

function Line({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.line}>
      <Ionicons name={icon} size={16} color={theme.colors.textMuted} />
      <Text variant="callout" style={{ flex: 1 }}>
        {value}
      </Text>
    </View>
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
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  poRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
