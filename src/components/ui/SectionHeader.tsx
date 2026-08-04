import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export interface SectionHeaderProps {
  title: string;
  /** Small caps line above the title — the Primark shelf-talker device. */
  eyebrow?: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  eyebrow,
  subtitle,
  actionLabel,
  onAction,
  style,
}: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View style={[styles.row, style]}>
      <View style={styles.text}>
        {eyebrow && (
          <Text variant="overline" color="sale" uppercase style={styles.eyebrow}>
            {eyebrow}
          </Text>
        )}
        <Text variant="title2" numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="footnote" color="secondary" numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>

      {actionLabel && (
        <PressableScale onPress={onAction} scaleTo={0.94} style={styles.action} accessibilityLabel={actionLabel}>
          <Text variant="footnote" weight="bold" color="primary" uppercase>
            {actionLabel}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={theme.colors.primary} />
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  text: {
    flex: 1,
  },
  eyebrow: {
    marginBottom: spacing.xs + 1,
  },
  subtitle: {
    marginTop: 3,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.sm,
  },
});
