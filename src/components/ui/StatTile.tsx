import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Sparkline } from '@/components/charts/Sparkline';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { formatPercent } from '@/utils/format';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export interface StatTileProps {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Percentage change vs the previous period. */
  trend?: number;
  /** Inverts the good/bad reading — useful for costs and stock-outs. */
  invertTrend?: boolean;
  sparkline?: number[];
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  hint?: string;
}

/**
 * One number, said clearly.
 *
 * The form heuristic says a single headline value is a stat tile, not a chart —
 * the sparkline is decoration for direction only, which is why it carries no
 * axes and no labels.
 */
export function StatTile({
  label,
  value,
  icon,
  trend,
  invertTrend = false,
  sparkline,
  tone = 'default',
  onPress,
  style,
  hint,
}: StatTileProps) {
  const theme = useTheme();

  const accent = {
    default: theme.colors.textSecondary,
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
  }[tone];

  const accentSoft = {
    default: theme.colors.surfaceAlt,
    primary: theme.colors.primarySoft,
    success: theme.colors.successSoft,
    warning: theme.colors.warningSoft,
    danger: theme.colors.dangerSoft,
  }[tone];

  const good = trend === undefined ? null : invertTrend ? trend <= 0 : trend >= 0;

  const body = (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: radius.md,
        },
        theme.elevation[1],
        style,
      ]}
    >
      <View style={styles.header}>
        {icon && (
          <View style={[styles.iconWrap, { backgroundColor: accentSoft }]}>
            <Ionicons name={icon} size={16} color={accent} />
          </View>
        )}
        {trend !== undefined && (
          <View
            style={[
              styles.trend,
              { backgroundColor: good ? theme.colors.successSoft : theme.colors.dangerSoft },
            ]}
          >
            <Ionicons
              name={trend >= 0 ? 'trending-up' : 'trending-down'}
              size={11}
              color={good ? theme.colors.success : theme.colors.danger}
            />
            <Text
              variant="caption"
              weight="bold"
              style={{ color: good ? theme.colors.success : theme.colors.danger }}
            >
              {formatPercent(trend, true)}
            </Text>
          </View>
        )}
      </View>

      <Text variant="caption" color="muted" uppercase numberOfLines={2} style={styles.label}>
        {label}
      </Text>
      <Text variant="title2" weight="extrabold" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>

      {hint && (
        <Text variant="caption" color="secondary" numberOfLines={1} style={styles.hint}>
          {hint}
        </Text>
      )}

      {sparkline && sparkline.length > 1 && (
        <View style={styles.spark}>
          <Sparkline values={sparkline} color={tone === 'default' ? theme.colors.primary : accent} />
        </View>
      )}
    </View>
  );

  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} scaleTo={0.975} accessibilityLabel={`${label} : ${value}`} style={style}>
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  label: {
    marginBottom: 2,
  },
  hint: {
    marginTop: 2,
  },
  spark: {
    marginTop: spacing.sm,
  },
});
