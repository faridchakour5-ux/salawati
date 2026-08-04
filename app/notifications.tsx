import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { AppNotification, NotificationKind } from '@/domain/models';
import { useNotificationStore } from '@/store/notificationStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatRelative } from '@/utils/format';

const META: Record<NotificationKind, { icon: keyof typeof Ionicons.glyphMap; tone: 'primary' | 'success' | 'warning' | 'danger' | 'info' }> = {
  'order-received': { icon: 'cart-outline', tone: 'primary' },
  'order-shipped': { icon: 'bicycle-outline', tone: 'info' },
  'order-delivered': { icon: 'checkmark-done-outline', tone: 'success' },
  'new-product': { icon: 'sparkles-outline', tone: 'primary' },
  promotion: { icon: 'pricetag-outline', tone: 'warning' },
  'low-stock': { icon: 'alert-circle-outline', tone: 'danger' },
  'payment-received': { icon: 'card-outline', tone: 'success' },
};

/**
 * Notification centre.
 *
 * Grouped by recency rather than by kind: people scan this screen asking
 * “what happened since I last looked?”, not “show me all promotions”.
 */
export default function NotificationsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { gutter } = useResponsive();

  const notifications = useNotificationStore((s) => s.notifications);
  const markRead = useNotificationStore((s) => s.markRead);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const remove = useNotificationStore((s) => s.remove);

  const unread = notifications.filter((n) => !n.read).length;
  const now = Date.now();

  const sections = [
    {
      title: "Aujourd'hui",
      data: notifications.filter((n) => now - new Date(n.createdAt).getTime() < 86400_000),
    },
    {
      title: 'Cette semaine',
      data: notifications.filter((n) => {
        const age = now - new Date(n.createdAt).getTime();
        return age >= 86400_000 && age < 7 * 86400_000;
      }),
    },
    {
      title: 'Plus ancien',
      data: notifications.filter((n) => now - new Date(n.createdAt).getTime() >= 7 * 86400_000),
    },
  ].filter((section) => section.data.length > 0);

  return (
    <Screen>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} non lue(s)` : 'Tout est à jour'}
        right={
          unread > 0 ? (
            <Button label="Tout lire" size="sm" variant="ghost" onPress={markAllRead} />
          ) : undefined
        }
      />

      <ContentWidth style={{ flex: 1 }}>
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-off-outline"
              title="Aucune notification"
              message="Vous serez prévenu du statut de vos commandes, des nouveautés et des promotions."
              actionLabel="Retour à la boutique"
              onAction={() => router.replace('/(shop)')}
            />
          }
          renderSectionHeader={({ section }) => (
            <Text variant="overline" color="muted" uppercase style={styles.sectionHeader}>
              {section.title}
            </Text>
          )}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}>
              <NotificationRow
                notification={item}
                onPress={() => {
                  markRead(item.id);
                  if (item.href) router.push(item.href as never);
                }}
                onDismiss={() => remove(item.id)}
              />
            </Animated.View>
          )}
        />
      </ContentWidth>
    </Screen>
  );
}

function NotificationRow({
  notification,
  onPress,
  onDismiss,
}: {
  notification: AppNotification;
  onPress: () => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const meta = META[notification.kind];

  const toneColor = {
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
    info: theme.colors.info,
  }[meta.tone];

  const toneSoft = {
    primary: theme.colors.primarySoft,
    success: theme.colors.successSoft,
    warning: theme.colors.warningSoft,
    danger: theme.colors.dangerSoft,
    info: theme.colors.infoSoft,
  }[meta.tone];

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onDismiss}
      scaleTo={0.985}
      accessibilityLabel={`${notification.title}. ${notification.body}`}
      accessibilityHint="Appui long pour supprimer"
      style={[
        styles.row,
        {
          backgroundColor: notification.read ? theme.colors.surface : theme.colors.surfaceAlt,
          borderColor: notification.read ? theme.colors.border : toneColor,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: toneSoft }]}>
        <Ionicons name={meta.icon} size={18} color={toneColor} />
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.rowHead}>
          <Text variant="subhead" weight={notification.read ? 'medium' : 'bold'} style={{ flex: 1 }} numberOfLines={1}>
            {notification.title}
          </Text>
          <Text variant="caption" color="muted">
            {formatRelative(notification.createdAt)}
          </Text>
        </View>
        <Text variant="caption" color="secondary" numberOfLines={2}>
          {notification.body}
        </Text>
      </View>

      {!notification.read && <View style={[styles.dot, { backgroundColor: toneColor }]} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  sectionHeader: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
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
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
