import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/**
 * Salawati mark — an open book drawn as two facing pages.
 *
 * Vector rather than a bitmap so it stays crisp on every density and can take
 * the theme's ink colour without shipping a second asset.
 */
export function Logo({ size = 32, color, background }: { size?: number; color?: string; background?: string }) {
  const theme = useTheme();
  const bg = background ?? theme.colors.primary;
  const fg = color ?? theme.colors.onPrimary;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.xs,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
        {/* Left page */}
        <Path
          d="M2 5.2c2.6-1.1 5.2-1.4 7.6-.6.9.3 1.4 1 1.4 1.9v12c0 .8-.8 1.3-1.5 1-2.2-.8-4.7-.6-7.1.4-.2.1-.4-.1-.4-.3V5.2z"
          fill={fg}
          opacity={0.92}
        />
        {/* Right page */}
        <Path
          d="M22 5.2c-2.6-1.1-5.2-1.4-7.6-.6-.9.3-1.4 1-1.4 1.9v12c0 .8.8 1.3 1.5 1 2.2-.8 4.7-.6 7.1.4.2.1.4-.1.4-.3V5.2z"
          fill={fg}
          opacity={0.62}
        />
        {/* Spine */}
        <Rect x="11.4" y="4" width="1.2" height="16.4" rx="0.6" fill={fg} />
      </Svg>
    </View>
  );
}
