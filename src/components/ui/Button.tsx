import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'sale' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'leading' | 'trailing';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  uppercase?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

const SIZES: Record<ButtonSize, { height: number; padding: number; gap: number; icon: number }> = {
  sm: { height: 36, padding: spacing.md, gap: spacing.xs, icon: 15 },
  md: { height: 46, padding: spacing.xl, gap: spacing.sm, icon: 17 },
  lg: { height: 54, padding: spacing['2xl'], gap: spacing.sm, icon: 19 },
};

/**
 * Primary action component.
 *
 * Primark's retail language is loud and rectangular: solid navy fills,
 * capitalised labels, generous height. Variants map to intent, never to a
 * colour name, so a rebrand cannot leak into screen code.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'leading',
  loading = false,
  disabled = false,
  fullWidth = false,
  uppercase = true,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const dims = SIZES[size];

  const palette: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: theme.colors.primary, fg: theme.colors.onPrimary, border: 'transparent' },
    secondary: { bg: theme.colors.surfaceAlt, fg: theme.colors.text, border: theme.colors.border },
    ghost: { bg: 'transparent', fg: theme.colors.primary, border: 'transparent' },
    outline: { bg: 'transparent', fg: theme.colors.text, border: theme.colors.borderStrong },
    sale: { bg: theme.colors.sale, fg: theme.colors.onSale, border: 'transparent' },
    danger: { bg: theme.colors.dangerSoft, fg: theme.colors.danger, border: 'transparent' },
  };
  const tone = palette[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      haptic={variant === 'primary' || variant === 'sale' ? 'medium' : 'light'}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        {
          height: dims.height,
          paddingHorizontal: dims.padding,
          gap: dims.gap,
          backgroundColor: tone.bg,
          borderColor: tone.border,
          borderWidth: tone.border === 'transparent' ? 0 : StyleSheet.hairlineWidth * 2,
          borderRadius: radius.sm,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.fg} />
      ) : (
        <>
          {icon && iconPosition === 'leading' && (
            <Ionicons name={icon} size={dims.icon} color={tone.fg} />
          )}
          <Text
            variant={size === 'sm' ? 'footnote' : 'subhead'}
            weight="bold"
            uppercase={uppercase}
            style={{ color: tone.fg }}
            numberOfLines={1}
          >
            {label}
          </Text>
          {icon && iconPosition === 'trailing' && (
            <Ionicons name={icon} size={dims.icon} color={tone.fg} />
          )}
        </>
      )}
    </PressableScale>
  );
}

/** Square icon-only button used throughout the header and toolbars. */
export function IconButton({
  icon,
  onPress,
  size = 40,
  variant = 'plain',
  color,
  badge,
  accessibilityLabel,
  style,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  size?: number;
  variant?: 'plain' | 'filled' | 'outline';
  color?: string;
  badge?: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const fg = color ?? theme.colors.text;

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: radius.sm,
          backgroundColor: variant === 'filled' ? theme.colors.surfaceAlt : 'transparent',
          borderWidth: variant === 'outline' ? StyleSheet.hairlineWidth * 2 : 0,
          borderColor: theme.colors.border,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size * 0.5} color={fg} />
      {badge !== undefined && badge > 0 && (
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.colors.sale, borderColor: theme.colors.bg },
          ]}
        >
          <Text variant="caption" weight="bold" style={{ color: '#FFFFFF', fontSize: 9.5 }}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 1,
    right: 1,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
