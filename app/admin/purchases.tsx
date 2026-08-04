import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge, BadgeTone, Chip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { PURCHASE_ORDERS, SUPPLIERS } from '@/data/seed';
import { PurchaseOrder, stockStateOf } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatNumber, pluralise } from '@/utils/format';

const STATUS: Record<PurchaseOrder['status'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  sent: { label: 'Envoyée', tone: 'info' },
  'partially-received': { label: 'Partielle', tone: 'warning' },
  received: { label: 'Reçue', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'danger' },
};

/**
 * Purchase orders and replenishment.
 *
 * The reorder suggestions are computed from the shelf, not from a wishlist:
 * anything at or under its threshold appears with a proposed quantity that
 * brings it back to three times the threshold.
 */
export default function PurchasesScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter } = useResponsive();

  const products = useProducts();
  const adjustStock = useCatalogStore((s) => s.adjustStock);
  const user = useAuthStore((s) => s.user);
  const storeId = useAuthStore((s) => s.activeStoreId);

  const [tab, setTab] = useState<'orders' | 'suggestions'>('orders');
  const [selected, setSelected] = useState<PurchaseOrder | null>(null);

  const suggestions = useMemo(
    () =>
      products
        .filter((p) => p.active && stockStateOf(p) !== 'in-stock')
        .map((product) => ({
          product,
          suggested: Math.max(10, product.lowStockThreshold * 3 - product.stock),
        }))
        .sort((a, b) => a.product.stock - b.product.stock),
    [products],
  );

  const pending = PURCHASE_ORDERS.filter((p) => p.status === 'sent' || p.status === 'partially-received');
  const committed = PURCHASE_ORDERS.filter((p) => p.status !== 'cancelled').reduce((sum, p) => sum + p.total, 0);

  const receive = (order: PurchaseOrder) => {
    for (const line of order.lines) {
      const outstanding = line.quantity - line.received;
      if (outstanding > 0) {
        adjustStock({
          productId: line.productId,
          type: 'entry',
          quantity: outstanding,
          reason: `Réception ${order.reference}`,
          actor: user?.fullName ?? 'Équipe',
          storeId,
        });
      }
    }
    toast.show({
      title: 'Réception enregistrée',
      message: `${order.reference} · stock mis à jour`,
      tone: 'success',
      icon: 'cube',
    });
    setSelected(null);
  };

  return (
    <Screen>
      <ScreenHeader title="Commandes fournisseurs" subtitle={pluralise(PURCHASE_ORDERS.length, 'commande')} />

      <View style={[styles.toolbar, { paddingHorizontal: gutter }]}>
        <View style={styles.statRow}>
          <StatTile label="En cours" value={String(pending.length)} icon="cart-outline" tone="primary" style={{ flex: 1 }} />
          <StatTile label="Engagé" value={formatMoney(committed, { compact: true, showDecimals: false })} icon="cash-outline" tone="warning" style={{ flex: 1 }} />
        </View>
        <View style={styles.chipRow}>
          <Chip label="Commandes" selected={tab === 'orders'} onPress={() => setTab('orders')} count={PURCHASE_ORDERS.length} />
          <Chip label="À réapprovisionner" selected={tab === 'suggestions'} onPress={() => setTab('suggestions')} count={suggestions.length} />
        </View>
      </View>

      <ContentWidth style={{ flex: 1 }}>
        {tab === 'orders' ? (
          <FlatList
            data={PURCHASE_ORDERS}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const received = item.lines.reduce((sum, l) => sum + l.received, 0);
              const ordered = item.lines.reduce((sum, l) => sum + l.quantity, 0);
              return (
                <Animated.View entering={FadeInDown.delay(index * 45).duration(320)}>
                  <PressableScale
                    onPress={() => setSelected(item)}
                    scaleTo={0.985}
                    accessibilityLabel={`${item.reference} · ${item.supplierName}`}
                    style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.cardHead}>
                      <View style={{ flex: 1 }}>
                        <Text variant="subhead" weight="bold">
                          {item.reference}
                        </Text>
                        <Text variant="caption" color="muted" numberOfLines={1}>
                          {item.supplierName} · attendu {formatDate(item.expectedAt, 'short')}
                        </Text>
                      </View>
                      <Badge label={STATUS[item.status].label} tone={STATUS[item.status].tone} />
                    </View>

                    <ProgressBar
                      value={ordered ? received / ordered : 0}
                      tone={item.status === 'received' ? 'success' : 'primary'}
                    />

                    <View style={styles.cardFoot}>
                      <Text variant="caption" color="secondary" style={{ flex: 1 }}>
                        {formatNumber(received)} / {formatNumber(ordered)} unités reçues
                      </Text>
                      <Text variant="subhead" weight="extrabold">
                        {formatMoney(item.total, { compact: true, showDecimals: false })}
                      </Text>
                    </View>
                  </PressableScale>
                </Animated.View>
              );
            }}
          />
        ) : (
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.product.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState icon="checkmark-done-outline" title="Rien à commander" message="Tous les articles sont au-dessus de leur seuil." compact />
            }
            renderItem={({ item, index }) => {
              const supplier = SUPPLIERS[index % SUPPLIERS.length];
              return (
                <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}>
                  <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                    <View style={styles.cardHead}>
                      <View style={{ flex: 1 }}>
                        <Text variant="subhead" weight="semibold" numberOfLines={1}>
                          {item.product.name}
                        </Text>
                        <Text variant="caption" color="muted" numberOfLines={1}>
                          {item.product.sku} · {supplier.name} · délai {supplier.leadTimeDays} j
                        </Text>
                      </View>
                      <Badge
                        label={item.product.stock === 0 ? 'Rupture' : `${item.product.stock} restants`}
                        tone={item.product.stock === 0 ? 'danger' : 'warning'}
                      />
                    </View>

                    <View style={styles.suggestion}>
                      <View style={{ flex: 1 }}>
                        <Text variant="caption" color="muted" uppercase>
                          Quantité suggérée
                        </Text>
                        <Text variant="title3" weight="extrabold">
                          {formatNumber(item.suggested)} unités
                        </Text>
                        <Text variant="caption" color="secondary">
                          Coût estimé {formatMoney(item.suggested * item.product.costPrice)}
                        </Text>
                      </View>
                      <Button
                        label="Ajouter"
                        size="sm"
                        icon="add"
                        onPress={() =>
                          toast.show({
                            title: 'Ajouté au bon de commande',
                            message: `${item.suggested} × ${item.product.name}`,
                            tone: 'success',
                          })
                        }
                      />
                    </View>
                  </View>
                </Animated.View>
              );
            }}
          />
        )}
      </ContentWidth>

      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.reference}
        subtitle={selected?.supplierName}
        footer={
          selected && (
            <Button
              label="Réceptionner la commande"
              icon="cube-outline"
              size="lg"
              fullWidth
              disabled={selected.status === 'received' || selected.status === 'cancelled'}
              onPress={() => receive(selected)}
            />
          )
        }
      >
        {selected && (
          <>
            <View style={styles.metaGrid}>
              <Meta label="Statut" value={STATUS[selected.status].label} />
              <Meta label="Créée le" value={formatDate(selected.createdAt)} />
              <Meta label="Attendue" value={formatDate(selected.expectedAt)} />
              <Meta label="Total" value={formatMoney(selected.total)} />
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Lignes
              </Text>
              {selected.lines.map((line) => (
                <View key={line.productId} style={styles.lineRow}>
                  <View style={{ flex: 1 }}>
                    <Text variant="callout" numberOfLines={1}>
                      {line.name}
                    </Text>
                    <Text variant="caption" color="muted">
                      {line.received} / {line.quantity} reçus · {formatMoney(line.unitCost)} l’unité
                    </Text>
                  </View>
                  <Ionicons
                    name={line.received >= line.quantity ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={line.received >= line.quantity ? theme.colors.success : theme.colors.textMuted}
                  />
                </View>
              ))}
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaCell}>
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
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  metaCell: {
    flexBasis: '44%',
    flexGrow: 1,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
