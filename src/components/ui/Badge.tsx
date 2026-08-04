import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export type BadgeTone = 'neutral' | 'primary' | 'sale' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Solid badges are for the loud retail moments (−30 %, NOUVEAU). */
  solid?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = 'neutral', icon, solid = false, size = 'sm', style }: BadgeProps) {
  const theme = useTheme();

  const tones: Record<BadgeTone, { soft: string; strong: string; on: string }> = {
    neutral: { soft: theme.colors.surfaceAlt, strong: theme.colors.text, on: theme.colors.textInverse },
    primary: { soft: theme.colors.primarySoft, strong: theme.colors.primary, on: theme.colors.onPrimary },
    sale: { soft: theme.colors.saleSoft, strong: theme.colors.sale, on: theme.colors.onSale },
    success: { soft: theme.colors.successSoft, strong: theme.colors.success, on: '#FFFFFF' },
    warning: { soft: theme.colors.warningSoft, strong: theme.colors.warning, on: '#FFFFFF' },
    danger: { soft: theme.colors.dangerSoft, strong: theme.colors.danger, on: '#FFFFFF' },
    info: { soft: theme.colors.infoSoft, strong: theme.colors.info, on: '#FFFFFF' },
  };
  const t = tones[tone];
  const fg = solid ? t.on : tone === 'neutral' ? theme.colors.textSecondary : t.strong;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: solid ? t.strong : t.soft,
          borderRadius: radius.xs,
          paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md,
          paddingVertical: size === 'sm' ? 3 : 5,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={size === 'sm' ? 11 : 13} color={fg} />}
      <Text variant={size === 'sm' ? 'caption' : 'footnote'} weight="bold" uppercase style={{ color: fg }}>
        {label}
      </Text>
    </View>
  );
}

/** Filter / selection chip with a pressed + selected state. */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  count,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  count?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const fg = selected ? theme.colors.onPrimary : theme.colors.textSecondary;

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
          borderColor: selected ? theme.colors.primary : theme.colors.border,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={14} color={fg} />}
      <Text variant="footnote" weight={selected ? 'bold' : 'medium'} style={{ color: fg }}>
        {label}
      </Text>
      {count !== undefined && (
        <Text variant="caption" weight="semibold" style={{ color: fg, opacity: 0.7 }}>
          {count}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
