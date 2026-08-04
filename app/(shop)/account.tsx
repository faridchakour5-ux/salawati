import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContentWidth, ListRow, Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Divider } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { STORES } from '@/data/seed';
import { LoyaltyTier } from '@/domain/models';
import { ROLE_LABELS, isStaffRole } from '@/domain/permissions';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useSyncStore } from '@/store/syncStore';
import { useUnreadCount } from '@/store/notificationStore';
import { useUserDataStore } from '@/store/userDataStore';
import { ThemePreference, useThemePreference } from '@/theme/ThemeProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatNumber, formatRelative } from '@/utils/format';

const TIER_LABELS: Record<LoyaltyTier, string> = {
  bronze: 'Bronze',
  silver: 'Argent',
  gold: 'Or',
  platinum: 'Platine',
};

const TIER_TARGET: Record<LoyaltyTier, number> = {
  bronze: 800,
  silver: 2500,
  gold: 5000,
  platinum: 5000,
};

export default function AccountScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const activeStoreId = useAuthStore((s) => s.activeStoreId);
  const { preference, setPreference } = useThemePreference();

  const orders = useOrderStore((s) => s.orders);
  const unread = useUnreadCount();
  const favorites = useUserDataStore((s) => s.favorites.length);
  const online = useSyncStore((s) => s.online);
  const setOnline = useSyncStore((s) => s.setOnline);
  const queue = useSyncStore((s) => s.queue.length);
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt);

  const myOrders = user ? orders.filter((o) => o.customerId === user.id) : [];

  if (!user) {
    return (
      <Screen>
        <ScrollView
          contentContainerStyle={[
            styles.guest,
            { paddingTop: insets.top + spacing['4xl'], paddingHorizontal: gutter },
          ]}
        >
          <View style={[styles.guestIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <Ionicons name="person-outline" size={32} color={theme.colors.primary} />
          </View>
          <Text variant="title1" align="center">
            Bienvenue chez Salawati
          </Text>
          <Text variant="callout" color="secondary" align="center" style={{ maxWidth: 320 }}>
            Connectez-vous pour suivre vos commandes, cumuler des points fidélité et retrouver vos
            favoris sur tous vos appareils.
          </Text>
          <View style={styles.guestActions}>
            <Button label="Se connecter" onPress={() => router.push('/(auth)/login')} fullWidth size="lg" />
            <Button
              label="Créer un compte"
              variant="secondary"
              onPress={() => router.push('/(auth)/register')}
              fullWidth
              size="lg"
            />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  const tierTarget = TIER_TARGET[user.loyaltyTier];
  const staff = isStaffRole(user.role);
  /* Loyalty is a customer programme: showing an employee a “Platine, 0 pts”
     card would be nonsense, so the whole block is scoped to real shoppers. */
  const showLoyalty = user.role === 'customer';

  return (
    <Screen>
      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + spacing.lg,
              paddingHorizontal: gutter,
              paddingBottom: layout.tabBar + spacing['5xl'],
            },
          ]}
        >
          {/* Identity */}
          <Animated.View entering={FadeInDown.duration(320)} style={styles.identity}>
            <Avatar name={user.fullName} size={62} status="online" />
            <View style={{ flex: 1, gap: 3 }}>
              <Text variant="title2" numberOfLines={1}>
                {user.fullName}
              </Text>
              <Text variant="footnote" color="secondary" numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.tags}>
                <Badge label={ROLE_LABELS[user.role]} tone={staff ? 'primary' : 'neutral'} />
                <Badge
                  label={`Depuis ${formatDate(user.createdAt, 'short')}`}
                  tone="neutral"
                />
              </View>
            </View>
          </Animated.View>

          {/* Loyalty */}
          {showLoyalty && (
          <Animated.View
            entering={FadeInDown.delay(60).duration(320)}
            style={[styles.loyalty, { backgroundColor: theme.colors.primary }]}
          >
            <View style={styles.loyaltyHead}>
              <View style={{ flex: 1 }}>
                <Text variant="overline" uppercase style={{ color: 'rgba(255,255,255,0.72)' }}>
                  Programme fidélité
                </Text>
                <Text variant="title1" weight="extrabold" style={{ color: '#FFFFFF' }}>
                  {formatNumber(user.loyaltyPoints)} pts
                </Text>
              </View>
              <View style={styles.tierBadge}>
                <Ionicons name="medal-outline" size={15} color="#FFFFFF" />
                <Text variant="caption" weight="bold" uppercase style={{ color: '#FFFFFF' }}>
                  {TIER_LABELS[user.loyaltyTier]}
                </Text>
              </View>
            </View>

            <ProgressBar
              value={user.loyaltyPoints / tierTarget}
              track="rgba(255,255,255,0.22)"
              tone="success"
              height={7}
            />
            <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
              {user.loyaltyTier === 'platinum'
                ? 'Vous profitez du niveau maximum — merci pour votre fidélité.'
                : `Encore ${formatNumber(Math.max(0, tierTarget - user.loyaltyPoints))} points pour le niveau suivant.`}
            </Text>

            <Button
              label="Mes récompenses"
              variant="secondary"
              size="sm"
              icon="gift-outline"
              onPress={() => router.push('/loyalty')}
              style={{ alignSelf: 'flex-start', marginTop: spacing.sm }}
            />
          </Animated.View>
          )}

          {/* Quick stats */}
          <View style={styles.statRow}>
            <QuickStat icon="receipt-outline" value={String(myOrders.length)} label="Commandes" onPress={() => router.push('/orders')} />
            <QuickStat icon="heart-outline" value={String(favorites)} label="Favoris" onPress={() => router.push('/(shop)/favorites')} />
            <QuickStat icon="notifications-outline" value={String(unread)} label="Non lues" onPress={() => router.push('/notifications')} />
          </View>

          {/* Back office */}
          {staff && (
            <PressableScale
              onPress={() => router.push('/(admin)')}
              scaleTo={0.98}
              accessibilityLabel="Ouvrir le tableau de bord administrateur"
              style={[styles.adminCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.primary }]}
            >
              <View style={[styles.adminIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <Ionicons name="speedometer-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="subhead" weight="bold">
                  Back-office Salawati
                </Text>
                <Text variant="caption" color="secondary">
                  Tableau de bord, stock, caisse, rapports · {ROLE_LABELS[user.role]}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.primary} />
            </PressableScale>
          )}

          {/* Orders & documents */}
          <Group title="Commandes & documents">
            <ListRow icon="receipt-outline" label="Mes commandes" value={String(myOrders.length)} onPress={() => router.push('/orders')} />
            <ListRow icon="document-text-outline" label="Mes factures" onPress={() => router.push('/orders?tab=invoices')} />
            <ListRow icon="repeat-outline" label="Retours & remboursements" onPress={() => router.push('/orders?tab=returns')} />
            <ListRow icon="bookmark-outline" label="Mes réservations" onPress={() => router.push('/orders?tab=reservations')} />
          </Group>

          {/* Preferences */}
          <Group title="Préférences">
            <View style={styles.themeRow}>
              <View style={[styles.listIcon, { backgroundColor: theme.colors.surfaceAlt }]}>
                <Ionicons name="contrast-outline" size={17} color={theme.colors.textSecondary} />
              </View>
              <Text variant="body" weight="medium" style={{ flex: 1 }}>
                Apparence
              </Text>
            </View>
            <SegmentedControl<ThemePreference>
              options={[
                { value: 'light', label: 'Clair' },
                { value: 'dark', label: 'Sombre' },
                { value: 'system', label: 'Système' },
              ]}
              value={preference}
              onChange={setPreference}
              size="sm"
            />

            <Divider spacing={spacing.sm} />

            <ListRow
              icon={online ? 'cloud-done-outline' : 'cloud-offline-outline'}
              label="Mode hors ligne"
              value={queue > 0 ? `${queue} en attente` : undefined}
              right={
                <Switch
                  value={!online}
                  onValueChange={(offline) => {
                    setOnline(!offline);
                    toast.show({
                      title: offline ? 'Mode hors ligne activé' : 'Reconnecté',
                      message: offline
                        ? 'Vos modifications seront synchronisées au retour du réseau.'
                        : 'Synchronisation des modifications en attente…',
                      tone: offline ? 'warning' : 'success',
                    });
                  }}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <ListRow
              icon="sync-outline"
              label="Dernière synchronisation"
              value={lastSyncAt ? formatRelative(lastSyncAt) : 'Jamais'}
            />
            <ListRow icon="location-outline" label="Magasin favori" value={STORES.find((s) => s.id === activeStoreId)?.city} />
            <ListRow icon="language-outline" label="Langue" value="Français" />
          </Group>

          {/* Support */}
          <Group title="Aide & support">
            <ListRow icon="chatbubbles-outline" label="Discuter avec la librairie" onPress={() => router.push('/chat')} />
            <ListRow icon="barcode-outline" label="Scanner un code-barres" onPress={() => router.push('/scanner')} />
            <ListRow icon="help-circle-outline" label="Questions fréquentes" onPress={() => toast.show({ title: 'FAQ', message: 'Bientôt disponible dans l’application.' })} />
            <ListRow icon="shield-checkmark-outline" label="Confidentialité & sécurité" onPress={() => toast.show({ title: 'Confidentialité', message: 'Vos données restent stockées sur votre appareil.' })} />
          </Group>

          <Button
            label="Se déconnecter"
            variant="danger"
            icon="log-out-outline"
            fullWidth
            onPress={() => {
              signOut();
              toast.show({ title: 'Déconnecté', message: 'À bientôt chez Salawati.', tone: 'default' });
            }}
          />

          <Text variant="caption" color="muted" align="center">
            Salawati v1.0.0 · Casablanca, Maroc
          </Text>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Text variant="overline" color="muted" uppercase>
        {title}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

function QuickStat({
  icon,
  value,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.quickStat, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Ionicons name={icon} size={18} color={theme.colors.primary} />
      <Text variant="title3" weight="extrabold">
        {value}
      </Text>
      <Text variant="caption" color="muted" uppercase>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing['2xl'],
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  tags: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  loyalty: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    gap: spacing.md,
  },
  loyaltyHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.xs,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  adminIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    gap: spacing.md,
  },
  groupCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  listIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guest: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  guestIcon: {
    width: 76,
    height: 76,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  guestActions: {
    marginTop: spacing.xl,
    gap: spacing.md,
    width: '100%',
    maxWidth: 360,
  },
});
