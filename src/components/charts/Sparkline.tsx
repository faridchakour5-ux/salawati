import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  filled?: boolean;
}

/**
 * Trend glyph for stat tiles.
 *
 * No axes, no labels, no interaction — it exists to say “rising” or “falling”
 * next to a number that already carries the precise value. Anything more and
 * it stops being a glyph and starts competing with the headline.
 */
export function Sparkline({ values, width = 68, height = 26, color, filled = true }: SparklineProps) {
  const theme = useTheme();
  const stroke = color ?? theme.colors.primary;
  const id = useMemo(() => `spark-${Math.random().toString(36).slice(2, 8)}`, []);

  const { line, area } = useMemo(() => {
    if (values.length < 2) return { line: '', area: '' };
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min || 1;
    const step = width / (values.length - 1);

    const points = values.map((value, i) => ({
      x: i * step,
      y: height - 2 - ((value - min) / span) * (height - 4),
    }));

    const d = points.reduce(
      (path, point, i) => (i === 0 ? `M ${point.x} ${point.y}` : `${path} L ${point.x} ${point.y}`),
      '',
    );
    return { line: d, area: `${d} L ${width} ${height} L 0 ${height} Z` };
  }, [values, width, height]);

  if (!line) return <View style={{ width, height }} />;

  return (
    <Svg width={width} height={height}>
      {filled && (
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity={0.24} />
            <Stop offset="1" stopColor={stroke} stopOpacity={0} />
          </LinearGradient>
        </Defs>
      )}
      {filled && <Path d={area} fill={`url(#${id})`} />}
      <Path d={line} stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
