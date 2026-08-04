import React from 'react';
import { StyleSheet, Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { TypeVariant, typeScale } from '@/theme/tokens';

type ColorRole =
  | 'default'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'primary'
  | 'sale'
  | 'success'
  | 'warning'
  | 'danger';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: ColorRole;
  /** Renders in capitals with the tracking the Primark labels use. */
  uppercase?: boolean;
  align?: TextStyle['textAlign'];
  /** Overrides the weight bundled with the variant. */
  weight?: 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';
}

const WEIGHT_FAMILY = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

/**
 * The only text primitive in the app.
 *
 * Screens never set `fontSize`/`fontFamily` by hand — they pick a variant, so
 * the whole product stays on one type ramp and a scale change is one edit.
 */
export function Text({
  variant = 'body',
  color = 'default',
  uppercase = false,
  align,
  weight,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const scale = typeScale[variant];

  const colorValue: string = {
    default: theme.colors.text,
    secondary: theme.colors.textSecondary,
    muted: theme.colors.textMuted,
    inverse: theme.colors.textInverse,
    primary: theme.colors.primary,
    sale: theme.colors.sale,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
  }[color];

  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[
        styles.base,
        {
          fontSize: scale.fontSize,
          lineHeight: scale.lineHeight,
          letterSpacing: uppercase ? Math.max(scale.letterSpacing, 0) + 0.8 : scale.letterSpacing,
          fontFamily: weight ? WEIGHT_FAMILY[weight] : scale.family,
          color: colorValue,
          textAlign: align,
          textTransform: uppercase ? 'uppercase' : undefined,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
