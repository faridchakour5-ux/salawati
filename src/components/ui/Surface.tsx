import React from 'react';
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { ElevationLevel, radius as radiusTokens, spacing } from '@/theme/tokens';

export interface SurfaceProps extends ViewProps {
  elevation?: ElevationLevel;
  radius?: keyof typeof radiusTokens;
  padded?: boolean | keyof typeof spacing;
  bordered?: boolean;
  /** `alt` uses the sunken cream tone — good for grouped rows. */
  tone?: 'surface' | 'alt' | 'sunken' | 'transparent';
  style?: StyleProp<ViewStyle>;
}

/**
 * A themed panel. Separation comes from a hairline border first and a very
 * light shadow second — stacking heavy shadows is what makes an interface
 * read as “template” rather than “product”.
 */
export function Surface({
  elevation = 0,
  radius = 'md',
  padded = false,
  bordered = true,
  tone = 'surface',
  style,
  children,
  ...rest
}: SurfaceProps) {
  const theme = useTheme();

  const backgroundColor = {
    surface: theme.colors.surface,
    alt: theme.colors.surfaceAlt,
    sunken: theme.colors.surfaceSunken,
    transparent: 'transparent',
  }[tone];

  const padding =
    padded === true ? spacing.lg : padded === false ? undefined : spacing[padded];

  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor,
          borderRadius: radiusTokens[radius],
          padding,
          borderWidth: bordered ? StyleSheet.hairlineWidth * 2 : 0,
          borderColor: theme.colors.border,
        },
        theme.elevation[elevation],
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Divider({
  spacing: gap = 0,
  inset = 0,
  style,
}: {
  spacing?: number;
  inset?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          height: StyleSheet.hairlineWidth * 2,
          backgroundColor: theme.colors.divider,
          marginVertical: gap,
          marginLeft: inset,
        },
        style,
      ]}
    />
  );
}

/** Vertical rhythm helper — avoids sprinkling `marginTop` everywhere. */
export function Spacer({ size = 'lg', horizontal = false }: { size?: keyof typeof spacing; horizontal?: boolean }) {
  return <View style={horizontal ? { width: spacing[size] } : { height: spacing[size] }} />;
}
