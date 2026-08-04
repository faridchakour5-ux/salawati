import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

import { MAX_SERIES, categoricalColor } from './palette';

export interface DonutSlice {
  label: string;
  value: number;
}

export interface DonutChartProps {
  data: DonutSlice[];
  size?: number;
  thickness?: number;
  /** Big number in the middle. */
  centerLabel?: string;
  centerValue?: string;
  format: (value: number) => string;
}

/**
 * Part-to-whole for a small number of named categories.
 *
 * Identity is never colour-alone: every slice appears in the legend with its
 * own swatch, name and value. A 2px surface-coloured gap separates adjacent
 * arcs, which is what keeps two similar hues legible for colour-blind readers.
 * Anything past the sixth slice folds into “Autres” rather than inventing a
 * seventh hue.
 */
export function DonutChart({
  data,
  size = 150,
  thickness = 22,
  centerLabel,
  centerValue,
  format,
}: DonutChartProps) {
  const theme = useTheme();

  const slices = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.value - a.value);
    if (sorted.length <= MAX_SERIES) return sorted;
    const head = sorted.slice(0, MAX_SERIES - 1);
    const rest = sorted.slice(MAX_SERIES - 1);
    return [...head, { label: 'Autres', value: rest.reduce((sum, s) => sum + s.value, 0) }];
  }, [data]);

  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  /* Two device pixels of surface between arcs, expressed in path units. */
  const gap = 2;

  let offset = 0;

  return (
    <View style={styles.root}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            {slices.map((slice, index) => {
              const length = (slice.value / total) * circumference;
              const dash = Math.max(0, length - gap);
              const element = (
                <Circle
                  key={slice.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={categoricalColor(theme.scheme, index)}
                  strokeWidth={thickness}
                  fill="none"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return element;
            })}
          </G>
        </Svg>

        <View style={styles.center}>
          {centerValue && (
            <Text variant="title3" weight="extrabold" numberOfLines={1}>
              {centerValue}
            </Text>
          )}
          {centerLabel && (
            <Text variant="caption" color="muted" uppercase>
              {centerLabel}
            </Text>
          )}
        </View>
      </View>

      {/* Legend is mandatory: it carries identity and the direct values. */}
      <View style={styles.legend}>
        {slices.map((slice, index) => (
          <View key={slice.label} style={styles.legendRow}>
            <View
              style={[styles.swatch, { backgroundColor: categoricalColor(theme.scheme, index) }]}
            />
            <Text variant="caption" numberOfLines={1} style={styles.legendLabel}>
              {slice.label}
            </Text>
            <Text variant="caption" weight="bold" color="secondary">
              {format(slice.value)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  center: {
    alignItems: 'center',
  },
  legend: {
    flex: 1,
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  legendLabel: {
    flex: 1,
  },
});
