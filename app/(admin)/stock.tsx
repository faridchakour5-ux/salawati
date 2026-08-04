import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, Screen } from '@/components/layout/Screen';
import { ProductCover } from '@/components/product/ProductCover';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { INVENTORY_SESSIONS } from '@/data/seed';
import { Product, StockMovementType, stockStateOf } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useCatalogStore, useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatNumber, formatRelative, pluralise } from '@/utils/format';

type Tab = 'alerts' | 'movements' | 'inventory';

const MOVEMENT_META: Record<StockMovementType, { label: string; icon: keyof typeof Ionicons.glyphMap; tone: 'success' | 'danger' | 'warning' | 'info' | 'primary' }> = {
  entry: { label: 'Entrée', icon: 'arrow-down-circle-outline', tone: 'success' },
  exit: { label: 'Sortie', icon: 'arrow-up-circle-outline', tone: 'warning' },
  sale: { label: 'Vente', icon: 'cart-outline', tone: 'primary' },
  return: { label: 'Retour', icon: 'return-down-back-outline', tone: 'info' },
  adjustment: { label: 'Ajustement', icon: 'options-outline', tone: 'warning' },
  transfer: { label: 'Transfert', icon: 'swap-horizontal-outline', tone: 'info' },
  loss: { label: 'Perte', icon: 'trash-outline', tone: 'danger' },
};

/**
 * Stock control.
 *
 * Three jobs on one screen: what needs reordering now, what moved recently,
 * and where the inventory count stands. Entries and exits are recorded through
 * a single sheet so the audit trail can never diverge from the count.
 */
export default function AdminStockScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const products = useProducts();
  const movements = useCatalogStore((s) => s.movements);
  const adjustStock = useCatalogStore((s) => s.adjustStock);
  const user = useAuthStore((s) => s.user);
  const storeId = useAuthStore((s) => s.activeStoreId);

  const [tab, setTab] = useState<Tab>('alerts');
  const [entry, setEntry] = useState<{ product: Product; type: StockMovementType; quantity: string; reason: string } | null>(null);

  const alerts = useMemo(
    () =>
      products
        .filter((p) => p.active && stockStateOf(p) !== 'in-stock')
        .sort((a, b) => a.stock - b.stock),
    [products],
  );

  const stats = {
    units: products.reduce((sum, p) => sum + p.stock, 0),
    value: products.reduce((sum, p) => sum + p.costPrice * p.stock, 0),
    out: products.filter((p) => stockStateOf(p) === 'out-of-stock').length,
    low: products.filter((p) => stockStateOf(p) === 'low-stock').length,
  };

  const openEntry = (product: Product, type: StockMovementType) =>
    setEntry({ product, type, quantity: type === 'entry' ? '10' : '1', reason: '' });

  const submitEntry = () => {
    if (!entry) return;
    const magnitude = Math.abs(Number(entry.quantity) || 0);
    if (magnitude === 0) return;
    const signed = entry.type === 'entry' || entry.type === 'return' ? magnitude : -magnitude;

    adjustStock({
      productId: entry.product.id,
      type: entry.type,
      quantity: signed,
      reason: entry.reason || MOVEMENT_META[entry.type].label,
      actor: user?.fullName ?? 'Équipe',
      storeId,
    });

    toast.show({
      title: `${MOVEMENT_META[entry.type].label} enregistrée`,
      message: `${entry.product.name} · ${signed > 0 ? '+' : ''}${signed}`,
      tone: 'success',
      icon: 'cube',
    });
    setEntry(null);
  };

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: gutter }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text variant="display">Stock</Text>
            <Text variant="footnote" color="secondary">
              {formatNumber(stats.units)} unités · {formatMoney(stats.value, { compact: true, showDecimals: false })}
            </Text>
          </View>
          <IconButton
            icon="barcode-outline"
            variant="filled"
            accessibilityLabel="Scanner une entrée"
            onPress={() => router.push('/scanner')}
          />
        </View>

        <View style={styles.statRow}>
          <StatTile label="Ruptures" value={formatNumber(stats.out)} icon="alert-circle-outline" tone={stats.out ? 'danger' : 'success'} style={{ flex: 1 }} />
          <StatTile label="Stock faible" value={formatNumber(stats.low)} icon="warning-outline" tone={stats.low ? 'warning' : 'success'} style={{ flex: 1 }} />
        </View>

        <SegmentedControl<Tab>
          options={[
            { value: 'alerts', label: 'Alertes', badge: alerts.length },
            { value: 'movements', label: 'Mouvements' },
            { value: 'inventory', label: 'Inventaire' },
          ]}
          value={tab}
          onChange={setTab}
          size="sm"
        />
      </View>

      <ContentWidth style={{ flex: 1 }}>
        {tab === 'alerts' && (
          <FlatList
            data={alerts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="checkmark-done-outline"
                title="Aucune alerte"
                message="Tous les articles sont au-dessus de leur seuil de réapprovisionnement."
                compact
              />
            }
            renderItem={({ item, index }) => {
              const state = stockStateOf(item);
              return (
                <Animated.View
                  entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}
                  layout={LinearTransition.springify().damping(20)}
                >
                  <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: state === 'out-of-stock' ? theme.colors.danger : theme.colors.border }]}>
                    <View style={styles.cardRow}>
                      <ProductCover product={item} width={44} height={58} compact cornerRadius={radius.xs} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text variant="subhead" weight="semibold" numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text variant="caption" color="muted">
                          {item.sku} · rayon {item.shelf}
                        </Text>
                        <Badge
                          label={state === 'out-of-stock' ? 'Rupture' : `${item.stock} / seuil ${item.lowStockThreshold}`}
                          tone={state === 'out-of-stock' ? 'danger' : 'warning'}
                        />
                      </View>
                    </View>

                    <ProgressBar
                      value={item.stock / Math.max(1, item.lowStockThreshold * 3)}
                      tone={state === 'out-of-stock' ? 'danger' : 'warning'}
                    />

                    <View style={styles.cardActions}>
                      <Button
                        label="Entrée stock"
                        size="sm"
                        icon="add-circle-outline"
                        style={{ flex: 1 }}
                        onPress={() => openEntry(item, 'entry')}
                      />
                      <Button
                        label="Commander"
                        size="sm"
                        variant="secondary"
                        icon="cart-outline"
                        style={{ flex: 1 }}
                        onPress={() => router.push('/admin/purchases')}
                      />
                    </View>
                  </View>
                </Animated.View>
              );
            }}
          />
        )}

        {tab === 'movements' && (
          <FlatList
            data={movements}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] }]}
            showsVerticalScrollIndicator={false}
            initialNumToRender={12}
            ListHeaderComponent={
              <View style={styles.quickRow}>
                <Chip label="Entrée" icon="arrow-down-circle-outline" onPress={() => openEntry(products[0], 'entry')} />
                <Chip label="Sortie" icon="arrow-up-circle-outline" onPress={() => openEntry(products[0], 'exit')} />
                <Chip label="Perte" icon="trash-outline" onPress={() => openEntry(products[0], 'loss')} />
                <Chip label="Transfert" icon="swap-horizontal-outline" onPress={() => openEntry(products[0], 'transfer')} />
              </View>
            }
            renderItem={({ item, index }) => {
              const meta = MOVEMENT_META[item.type];
              const tone = {
                success: theme.colors.success,
                danger: theme.colors.danger,
                warning: theme.colors.warning,
                info: theme.colors.info,
                primary: theme.colors.primary,
              }[meta.tone];
              return (
                <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 30).duration(280)}>
                  <View style={[styles.movement, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                    <View style={[styles.movementIcon, { backgroundColor: `${tone}1A` }]}>
                      <Ionicons name={meta.icon} size={17} color={tone} />
                    </View>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text variant="subhead" weight="semibold" numberOfLines={1}>
                        {item.productName}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {meta.label} · {item.reason} · {item.actor}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        variant="subhead"
                        weight="extrabold"
                        style={{ color: item.quantity > 0 ? theme.colors.success : theme.colors.danger }}
                      >
                        {item.quantity > 0 ? '+' : ''}
                        {item.quantity}
                      </Text>
                      <Text variant="caption" color="muted">
                        {formatRelative(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                </Animated.View>
              );
            }}
          />
        )}

        {tab === 'inventory' && (
          <FlatList
            data={INVENTORY_SESSIONS}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: layout.tabBar + spacing['4xl'] }]}
            ListHeaderComponent={
              <Button
                label="Démarrer un inventaire"
                icon="clipboard-outline"
                fullWidth
                onPress={() =>
                  toast.show({
                    title: 'Inventaire ouvert',
                    message: 'Scannez les articles pour compter le rayon.',
                    tone: 'success',
                  })
                }
                style={{ marginBottom: spacing.md }}
              />
            }
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <View style={styles.cardRow}>
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="bold">
                      {item.reference}
                    </Text>
                    <Text variant="caption" color="muted">
                      Ouvert le {formatDate(item.startedAt)}
                      {item.closedAt ? ` · clos le ${formatDate(item.closedAt)}` : ''}
                    </Text>
                  </View>
                  <Badge label={item.status === 'open' ? 'En cours' : 'Clôturé'} tone={item.status === 'open' ? 'warning' : 'success'} />
                </View>
                <View style={styles.inventoryStats}>
                  <View style={{ flex: 1 }}>
                    <Text variant="title3" weight="extrabold">
                      {formatNumber(item.countedItems)}
                    </Text>
                    <Text variant="caption" color="muted" uppercase>
                      articles comptés
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="title3" weight="extrabold" color={item.discrepancies > 5 ? 'danger' : 'default'}>
                      {formatNumber(item.discrepancies)}
                    </Text>
                    <Text variant="caption" color="muted" uppercase>
                      écarts
                    </Text>
                  </View>
                </View>
              </View>
            )}
          />
        )}
      </ContentWidth>

      {/* Movement sheet */}
      <Sheet
        visible={Boolean(entry)}
        onClose={() => setEntry(null)}
        title={entry ? `${MOVEMENT_META[entry.type].label} de stock` : ''}
        subtitle={entry?.product.name}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button label="Annuler" variant="secondary" onPress={() => setEntry(null)} style={{ flex: 1 }} />
            <Button label="Valider" style={{ flex: 1.4 }} onPress={submitEntry} />
          </View>
        }
      >
        {entry && (
          <>
            <View style={styles.chipWrap}>
              {(Object.keys(MOVEMENT_META) as StockMovementType[])
                .filter((type) => type !== 'sale')
                .map((type) => (
                  <Chip
                    key={type}
                    label={MOVEMENT_META[type].label}
                    icon={MOVEMENT_META[type].icon}
                    selected={entry.type === type}
                    onPress={() => setEntry({ ...entry, type })}
                  />
                ))}
            </View>

            <View style={[styles.entryProduct, { backgroundColor: theme.colors.surfaceAlt }]}>
              <ProductCover product={entry.product} width={40} height={52} compact cornerRadius={radius.xs} />
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="semibold" numberOfLines={1}>
                  {entry.product.name}
                </Text>
                <Text variant="caption" color="muted">
                  Stock actuel : {formatNumber(entry.product.stock)} · seuil {entry.product.lowStockThreshold}
                </Text>
              </View>
            </View>

            <Input
              label="Quantité"
              value={entry.quantity}
              onChangeText={(quantity) => setEntry({ ...entry, quantity })}
              keyboardType="number-pad"
              icon="calculator-outline"
              size="lg"
            />
            <Input
              label="Motif"
              value={entry.reason}
              onChangeText={(reason) => setEntry({ ...entry, reason })}
              placeholder={MOVEMENT_META[entry.type].label}
              icon="document-text-outline"
            />

            <View style={[styles.preview, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="cube-outline" size={17} color={theme.colors.primary} />
              <Text variant="caption" color="secondary" style={{ flex: 1 }}>
                Nouveau stock après validation :{' '}
                <Text variant="caption" weight="bold">
                  {formatNumber(
                    Math.max(
                      0,
                      entry.product.stock +
                        (entry.type === 'entry' || entry.type === 'return' ? 1 : -1) *
                          Math.abs(Number(entry.quantity) || 0),
                    ),
                  )}
                </Text>{' '}
                unités
              </Text>
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  list: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  movement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  movementIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inventoryStats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  entryProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
});
