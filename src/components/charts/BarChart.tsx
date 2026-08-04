import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

export interface BarDatum {
  label: string;
  value: number;
  /** Optional secondary line under the label. */
  detail?: string;
}

export interface BarChartProps {
  data: BarDatum[];
  format: (value: number) => string;
  color?: string;
  /** Horizontal bars read better when the labels are words, not dates. */
  orientation?: 'horizontal' | 'vertical';
  height?: number;
}

/**
 * Magnitude comparison across a handful of named things.
 *
 * Bars carry one hue only — identity comes from the label next to each bar, so
 * a per-bar rainbow would encode nothing. Values are direct-labelled, which is
 * also the secondary encoding the palette contract requires.
 */
export function BarChart({
  data,
  format,
  color,
  orientation = 'horizontal',
  height = 180,
}: BarChartProps) {
  const theme = useTheme();
  const fill = color ?? theme.colors.primary;
  const max = Math.max(...data.map((d) => d.value), 1);

  if (orientation === 'vertical') {
    return <VerticalBars data={data} format={format} fill={fill} max={max} height={height} />;
  }

  return (
    <View style={styles.rows}>
      {data.map((datum, index) => (
        <Animated.View
          key={`${datum.label}-${index}`}
          entering={FadeInDown.delay(index * 45).duration(320).springify().damping(19)}
          style={styles.row}
        >
          <View style={styles.rowHeader}>
            <View style={styles.rowLabel}>
              <Text variant="footnote" weight="semibold" numberOfLines={1}>
                {datum.label}
              </Text>
              {datum.detail && (
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {datum.detail}
                </Text>
              )}
            </View>
            <Text variant="footnote" weight="bold" color="secondary">
              {format(datum.value)}
            </Text>
          </View>

          <View style={[styles.track, { backgroundColor: theme.colors.surfaceSunken }]}>
            <View
              style={[
                styles.fill,
                { width: `${Math.max(3, (datum.value / max) * 100)}%`, backgroundColor: fill },
              ]}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

function VerticalBars({
  data,
  format,
  fill,
  max,
  height,
}: {
  data: BarDatum[];
  format: (value: number) => string;
  fill: string;
  max: number;
  height: number;
}) {
  const theme = useTheme();
  const [active, setActive] = useState<number | null>(null);
  const [, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const plotHeight = height - 34;

  return (
    <View onLayout={onLayout}>
      <View style={[styles.verticalPlot, { height: plotHeight }]}>
        {data.map((datum, index) => {
          const isActive = active === index;
          return (
            <View key={`${datum.label}-${index}`} style={styles.verticalSlot}>
              {isActive && (
                <Text variant="caption" weight="bold" style={styles.verticalValue}>
                  {format(datum.value)}
                </Text>
              )}
              <View
                onTouchStart={() => setActive(index)}
                onTouchEnd={() => setActive(null)}
                style={[
                  styles.verticalBar,
                  {
                    height: Math.max(4, (datum.value / max) * (plotHeight - 18)),
                    backgroundColor: isActive ? fill : theme.colors.primarySoft,
                    borderColor: fill,
                    borderWidth: isActive ? 0 : StyleSheet.hairlineWidth * 2,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.verticalLabels}>
        {data.map((datum, index) => (
          <Text
            key={`${datum.label}-lbl-${index}`}
            variant="caption"
            color={active === index ? 'default' : 'muted'}
            style={styles.verticalLabel}
            numberOfLines={1}
          >
            {datum.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: spacing.lg,
  },
  row: {
    gap: spacing.sm,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowLabel: {
    flex: 1,
  },
  track: {
    height: 8,
    borderRadius: radius.xs,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    /* 4px rounded data-end, square where it meets the baseline. */
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  verticalPlot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  verticalSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  verticalBar: {
    width: '78%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  verticalValue: {
    marginBottom: spacing.xs,
  },
  verticalLabels: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  verticalLabel: {
    flex: 1,
    textAlign: 'center',
  },
});
