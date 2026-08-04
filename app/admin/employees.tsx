import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ContentWidth, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, Chip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { EMPLOYEES, STORES } from '@/data/seed';
import { Role, User } from '@/domain/models';
import {
  ALL_PERMISSIONS,
  PERMISSION_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  permissionsFor,
} from '@/domain/permissions';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatDate, formatRelative, pluralise } from '@/utils/format';

const ROLES: Role[] = ['admin', 'manager', 'cashier', 'staff'];

const ROLE_ICON: Record<Role, keyof typeof Ionicons.glyphMap> = {
  admin: 'shield-checkmark-outline',
  manager: 'briefcase-outline',
  cashier: 'card-outline',
  staff: 'cube-outline',
  customer: 'person-outline',
};

/**
 * Staff and permissions.
 *
 * The permission matrix is rendered from the same table the app enforces, so
 * what a manager reads here is exactly what the guard checks at runtime.
 */
export default function EmployeesScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter } = useResponsive();

  const [selected, setSelected] = useState<User | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');

  const results = roleFilter === 'all' ? EMPLOYEES : EMPLOYEES.filter((e) => e.role === roleFilter);

  return (
    <Screen>
      <ScreenHeader
        title="Employés"
        subtitle={pluralise(EMPLOYEES.length, 'membre')}
        right={
          <Button
            label="Inviter"
            size="sm"
            variant="ghost"
            icon="person-add-outline"
            onPress={() => toast.show({ title: 'Invitation', message: 'Un lien d’activation sera envoyé par e-mail.', tone: 'info' })}
          />
        }
      />

      <View style={[styles.chipRow, { paddingHorizontal: gutter }]}>
        <Chip label="Tous" selected={roleFilter === 'all'} onPress={() => setRoleFilter('all')} count={EMPLOYEES.length} />
        {ROLES.map((role) => (
          <Chip
            key={role}
            label={ROLE_LABELS[role]}
            icon={ROLE_ICON[role]}
            selected={roleFilter === role}
            onPress={() => setRoleFilter(role)}
            count={EMPLOYEES.filter((e) => e.role === role).length}
          />
        ))}
      </View>

      <ContentWidth style={{ flex: 1 }}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <View style={[styles.matrix, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text variant="overline" color="muted" uppercase>
                Matrice des permissions
              </Text>
              {ROLES.map((role) => (
                <View key={role} style={styles.matrixRow}>
                  <View style={styles.matrixHead}>
                    <Ionicons name={ROLE_ICON[role]} size={16} color={theme.colors.primary} />
                    <Text variant="subhead" weight="bold">
                      {ROLE_LABELS[role]}
                    </Text>
                    <Text variant="caption" color="muted">
                      {permissionsFor(role).length}/{ALL_PERMISSIONS.length}
                    </Text>
                  </View>
                  <Text variant="caption" color="secondary">
                    {ROLE_DESCRIPTIONS[role]}
                  </Text>
                </View>
              ))}
            </View>
          }
          renderItem={({ item, index }) => {
            const store = STORES.find((s) => s.id === item.storeId);
            return (
              <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
                <PressableScale
                  onPress={() => setSelected(item)}
                  scaleTo={0.985}
                  accessibilityLabel={`${item.fullName}, ${ROLE_LABELS[item.role]}`}
                  style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <Avatar name={item.fullName} size={44} status={item.active ? 'online' : 'offline'} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="subhead" weight="semibold" numberOfLines={1}>
                      {item.fullName}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {store?.name ?? 'Tous magasins'} · {item.lastActiveAt ? formatRelative(item.lastActiveAt) : '—'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Badge label={ROLE_LABELS[item.role]} tone="primary" />
                    {!item.active && <Badge label="Désactivé" tone="neutral" />}
                  </View>
                </PressableScale>
              </Animated.View>
            );
          }}
        />
      </ContentWidth>

      <Sheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName}
        subtitle={selected ? ROLE_LABELS[selected.role] : undefined}
        footer={
          selected && (
            <Button
              label={selected.active ? 'Désactiver l’accès' : 'Réactiver l’accès'}
              variant={selected.active ? 'danger' : 'primary'}
              fullWidth
              onPress={() => {
                toast.show({
                  title: selected.active ? 'Accès désactivé' : 'Accès réactivé',
                  message: selected.fullName,
                  tone: selected.active ? 'warning' : 'success',
                });
                setSelected(null);
              }}
            />
          )
        }
      >
        {selected && (
          <>
            <View style={styles.detailHead}>
              <Avatar name={selected.fullName} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="callout" color="secondary">
                  {selected.email}
                </Text>
                <Text variant="caption" color="muted">
                  Dans l’équipe depuis le {formatDate(selected.createdAt)}
                </Text>
                <Text variant="caption" color="muted">
                  {STORES.find((s) => s.id === selected.storeId)?.name ?? 'Tous magasins'}
                </Text>
              </View>
            </View>

            <View style={{ gap: spacing.md }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Rôle
              </Text>
              <View style={styles.chipWrap}>
                {ROLES.map((role) => (
                  <Chip
                    key={role}
                    label={ROLE_LABELS[role]}
                    icon={ROLE_ICON[role]}
                    selected={selected.role === role}
                    onPress={() =>
                      toast.show({
                        title: 'Rôle mis à jour',
                        message: `${selected.fullName} · ${ROLE_LABELS[role]}`,
                        tone: 'success',
                      })
                    }
                  />
                ))}
              </View>
              <Text variant="caption" color="secondary">
                {ROLE_DESCRIPTIONS[selected.role]}
              </Text>
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text variant="footnote" weight="bold" uppercase color="secondary">
                Permissions accordées
              </Text>
              {ALL_PERMISSIONS.map((permission) => {
                const granted = permissionsFor(selected.role).includes(permission);
                return (
                  <View key={permission} style={styles.permissionRow}>
                    <Ionicons
                      name={granted ? 'checkmark-circle' : 'close-circle-outline'}
                      size={17}
                      color={granted ? theme.colors.success : theme.colors.textMuted}
                    />
                    <Text variant="callout" color={granted ? 'default' : 'muted'} style={{ flex: 1 }}>
                      {PERMISSION_LABELS[permission]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    paddingVertical: spacing.md,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing['5xl'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  matrix: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.lg,
  },
  matrixRow: {
    gap: 3,
  },
  matrixHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
