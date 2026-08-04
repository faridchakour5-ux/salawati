import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

/**
 * Shown wherever a list can legitimately be empty. Always offers a way out —
 * a dead end with no action is the fastest way to lose a session.
 */
export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  style,
  compact = false,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <Animated.View
      entering={FadeInDown.duration(320).springify().damping(18)}
      style={[styles.container, { paddingVertical: compact ? spacing['3xl'] : spacing['6xl'] }, style]}
    >
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border },
        ]}
      >
        <Ionicons name={icon} size={30} color={theme.colors.textMuted} />
      </View>

      <Text variant="title3" align="center" style={styles.title}>
        {title}
      </Text>
      <Text variant="callout" color="secondary" align="center" style={styles.message}>
        {message}
      </Text>

      {(actionLabel || secondaryLabel) && (
        <View style={styles.actions}>
          {actionLabel && <Button label={actionLabel} onPress={onAction} size="md" />}
          {secondaryLabel && (
            <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" size="md" />
          )}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    marginBottom: spacing.xl,
  },
  title: {
    marginBottom: spacing.sm,
  },
  message: {
    maxWidth: 320,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing['2xl'],
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
