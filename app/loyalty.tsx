import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { COUPONS } from '@/data/seed';
import { LoyaltyTier } from '@/domain/models';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatMoney, formatNumber } from '@/utils/format';

const TIERS: { key: LoyaltyTier; label: string; threshold: number; perks: string[] }[] = [
  { key: 'bronze', label: 'Bronze', threshold: 0, perks: ['1 point par 10 DH', 'Offres du mois'] },
  { key: 'silver', label: 'Argent', threshold: 800, perks: ['+10 % de points', 'Livraison offerte dès 250 DH'] },
  { key: 'gold', label: 'Or', threshold: 2500, perks: ['+25 % de points', 'Réservations prioritaires', 'Cadeau anniversaire'] },
  { key: 'platinum', label: 'Platine', threshold: 5000, perks: ['+50 % de points', 'Livraison toujours offerte', 'Accès aux ventes privées'] },
];

const REWARDS = [
  { id: 'rw-1', cost: 500, label: 'Bon de 50 DH', icon: 'cash-outline' as const },
  { id: 'rw-2', cost: 900, label: 'Livraison offerte à vie (1 an)', icon: 'bicycle-outline' as const },
  { id: 'rw-3', cost: 1500, label: 'Marque-page cuir gravé', icon: 'bookmark-outline' as const },
  { id: 'rw-4', cost: 2500, label: 'Bon de 300 DH', icon: 'gift-outline' as const },
];

/** Points, tiers and coupons — the retention surface. */
export default function LoyaltyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { gutter } = useResponsive();

  const user = useAuthStore((s) => s.user);

  if (!user) {
    return (
      <Screen>
        <ScreenHeader title="Fidélité" />
        <EmptyState
          icon="gift-outline"
          title="Rejoignez le programme"
          message="Créez un compte pour cumuler des points à chaque achat et débloquer des récompenses."
          actionLabel="Se connecter"
          onAction={() => router.push('/(auth)/login')}
        />
      </Screen>
    );
  }

  const currentTierIndex = TIERS.findIndex((t) => t.key === user.loyaltyTier);
  const nextTier = TIERS[currentTierIndex + 1];

  return (
    <Screen>
      <ScreenHeader title="Programme fidélité" subtitle={`${formatNumber(user.loyaltyPoints)} points`} />

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          {/* Card */}
          <Animated.View
            entering={FadeInDown.duration(340)}
            style={[styles.card, { backgroundColor: theme.colors.primary }]}
          >
            <View style={styles.cardTop}>
              <Text variant="overline" uppercase style={{ color: 'rgba(255,255,255,0.7)' }}>
                Carte Salawati
              </Text>
              <Badge label={TIERS[currentTierIndex].label} tone="neutral" solid />
            </View>

            <Text variant="display" weight="extrabold" style={{ color: '#FFFFFF' }}>
              {formatNumber(user.loyaltyPoints)}
            </Text>
            <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.8)' }}>
              points disponibles · {user.fullName}
            </Text>

            {nextTier && (
              <View style={{ gap: 6, marginTop: spacing.md }}>
                <ProgressBar
                  value={user.loyaltyPoints / nextTier.threshold}
                  track="rgba(255,255,255,0.22)"
                  tone="success"
                  height={7}
                />
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {formatNumber(nextTier.threshold - user.loyaltyPoints)} points avant le niveau{' '}
                  {nextTier.label}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Tiers */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              Les niveaux
            </Text>
            {TIERS.map((tier, index) => {
              const reached = index <= currentTierIndex;
              return (
                <View
                  key={tier.key}
                  style={[
                    styles.tier,
                    {
                      backgroundColor: reached ? theme.colors.primarySoft : theme.colors.surface,
                      borderColor: reached ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.tierHead}>
                    <Ionicons
                      name={reached ? 'medal' : 'medal-outline'}
                      size={20}
                      color={reached ? theme.colors.primary : theme.colors.textMuted}
                    />
                    <Text variant="subhead" weight="bold" style={{ flex: 1 }}>
                      {tier.label}
                    </Text>
                    <Text variant="caption" color="muted">
                      dès {formatNumber(tier.threshold)} pts
                    </Text>
                  </View>
                  {tier.perks.map((perk) => (
                    <View key={perk} style={styles.perk}>
                      <Ionicons name="checkmark" size={13} color={reached ? theme.colors.success : theme.colors.textMuted} />
                      <Text variant="caption" color={reached ? 'secondary' : 'muted'}>
                        {perk}
                      </Text>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>

          {/* Rewards */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              Échanger mes points
            </Text>
            {REWARDS.map((reward) => {
              const affordable = user.loyaltyPoints >= reward.cost;
              return (
                <PressableScale
                  key={reward.id}
                  onPress={() =>
                    toast.show({
                      title: affordable ? 'Récompense réservée' : 'Points insuffisants',
                      message: affordable
                        ? `${reward.label} · à retirer en magasin`
                        : `Il vous manque ${formatNumber(reward.cost - user.loyaltyPoints)} points.`,
                      tone: affordable ? 'success' : 'warning',
                    })
                  }
                  scaleTo={0.98}
                  accessibilityLabel={`${reward.label}, ${reward.cost} points`}
                  style={[
                    styles.reward,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, opacity: affordable ? 1 : 0.6 },
                  ]}
                >
                  <View style={[styles.rewardIcon, { backgroundColor: theme.colors.surfaceAlt }]}>
                    <Ionicons name={reward.icon} size={18} color={theme.colors.primary} />
                  </View>
                  <Text variant="subhead" weight="semibold" style={{ flex: 1 }} numberOfLines={2}>
                    {reward.label}
                  </Text>
                  <Badge label={`${formatNumber(reward.cost)} pts`} tone={affordable ? 'primary' : 'neutral'} />
                </PressableScale>
              );
            })}
          </View>

          {/* Coupons */}
          <View style={styles.section}>
            <Text variant="overline" color="muted" uppercase>
              Mes coupons
            </Text>
            {COUPONS.map((coupon) => {
              const expired = new Date(coupon.expiresAt) < new Date();
              return (
                <View
                  key={coupon.id}
                  style={[
                    styles.coupon,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: expired || coupon.used ? theme.colors.border : theme.colors.sale,
                      opacity: expired || coupon.used ? 0.55 : 1,
                    },
                  ]}
                >
                  <View style={styles.couponLeft}>
                    <Text variant="title3" weight="extrabold" color={expired || coupon.used ? 'muted' : 'sale'}>
                      {coupon.kind === 'percent' ? `−${coupon.value}%` : `−${formatMoney(coupon.value, { showDecimals: false })}`}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="subhead" weight="bold">
                      {coupon.code}
                    </Text>
                    <Text variant="caption" color="secondary">
                      {coupon.label}
                    </Text>
                    <Text variant="caption" color="muted">
                      {coupon.used ? 'Déjà utilisé' : expired ? 'Expiré' : `Valable jusqu’au ${formatDate(coupon.expiresAt)}`}
                      {coupon.minimumSpend > 0 ? ` · dès ${formatMoney(coupon.minimumSpend, { showDecimals: false })}` : ''}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          <Button
            label="Continuer mes achats"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/(shop)')}
          />
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  card: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    gap: 3,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
  tier: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: 5,
  },
  tierHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 3,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  rewardIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coupon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderStyle: 'dashed',
  },
  couponLeft: {
    width: 72,
    alignItems: 'center',
  },
});
