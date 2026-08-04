import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { formatMoney } from '@/utils/format';

export interface AreaPoint {
  label: string;
  value: number;
}

export interface AreaChartProps {
  data: AreaPoint[];
  height?: number;
  /** Formats the crosshair readout and the final direct label. */
  format?: (value: number) => string;
  color?: string;
  /** Draws the x labels under the plot. */
  showLabels?: boolean;
}

const PADDING = { top: 18, right: 12, bottom: 22, left: 12 };

/**
 * Single-series area chart with a touch crosshair.
 *
 * One series means no legend — the card title names it. The last point carries
 * a direct label so the headline value is readable without interacting, and the
 * grid is kept recessive so the shape, not the scaffolding, is what reads.
 */
export function AreaChart({ data, height = 168, format, color, showLabels = true }: AreaChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const stroke = color ?? theme.colors.primary;
  const plotWidth = Math.max(0, width - PADDING.left - PADDING.right);
  const plotHeight = height - PADDING.top - PADDING.bottom;

  const geometry = useMemo(() => {
    if (data.length === 0 || plotWidth <= 0) {
      return { points: [] as { x: number; y: number }[], line: '', area: '', min: 0, max: 0 };
    }

    const values = data.map((d) => d.value);
    const rawMax = Math.max(...values);
    const rawMin = Math.min(...values);
    /* Pad the domain so the curve never grazes the frame. */
    const max = rawMax + (rawMax - rawMin) * 0.15 || 1;
    const min = Math.max(0, rawMin - (rawMax - rawMin) * 0.35);
    const span = max - min || 1;

    const step = data.length > 1 ? plotWidth / (data.length - 1) : 0;
    const points = data.map((d, i) => ({
      x: PADDING.left + i * step,
      y: PADDING.top + plotHeight - ((d.value - min) / span) * plotHeight,
    }));

    /* Catmull-Rom → cubic Bézier: smooth without the overshoot a naive
       quadratic smoothing introduces on spiky retail data. */
    let line = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] ?? points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] ?? p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      line += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
    }

    const baseline = PADDING.top + plotHeight;
    const area = `${line} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`;

    return { points, line, area, min, max };
  }, [data, plotWidth, plotHeight]);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const pick = (x: number) => {
    if (geometry.points.length === 0) return;
    const step = plotWidth / Math.max(1, data.length - 1);
    const index = Math.round((x - PADDING.left) / step);
    setActiveIndex(Math.max(0, Math.min(data.length - 1, index)));
  };

  const pan = Gesture.Pan()
    .onBegin((event) => runOnJS(pick)(event.x))
    .onUpdate((event) => runOnJS(pick)(event.x))
    .onFinalize(() => runOnJS(setActiveIndex)(null));

  const active = activeIndex !== null ? data[activeIndex] : null;
  const activePoint = activeIndex !== null ? geometry.points[activeIndex] : null;
  const last = geometry.points[geometry.points.length - 1];
  const formatValue = format ?? ((value: number) => formatMoney(value, { compact: true, showDecimals: false }));

  return (
    <View onLayout={onLayout}>
      <GestureDetector gesture={pan}>
        <View style={{ height }}>
          {width > 0 && (
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={stroke} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={stroke} stopOpacity={0.01} />
                </LinearGradient>
              </Defs>

              {/* Recessive baseline — the only grid line the chart needs. */}
              <Line
                x1={PADDING.left}
                y1={PADDING.top + plotHeight}
                x2={width - PADDING.right}
                y2={PADDING.top + plotHeight}
                stroke={theme.colors.divider}
                strokeWidth={1}
              />

              <Path d={geometry.area} fill="url(#areaFill)" />
              <Path
                d={geometry.line}
                stroke={stroke}
                strokeWidth={2}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {activePoint && (
                <>
                  <Line
                    x1={activePoint.x}
                    y1={PADDING.top - 6}
                    x2={activePoint.x}
                    y2={PADDING.top + plotHeight}
                    stroke={theme.colors.borderStrong}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <Circle cx={activePoint.x} cy={activePoint.y} r={6} fill={stroke} stroke={theme.colors.surface} strokeWidth={2} />
                </>
              )}

              {!activePoint && last && (
                <Circle cx={last.x} cy={last.y} r={5} fill={stroke} stroke={theme.colors.surface} strokeWidth={2} />
              )}
            </Svg>
          )}

          {/* Readout floats above the plot so it never covers the curve. */}
          <View style={styles.readout} pointerEvents="none">
            <Text variant="caption" color="muted">
              {active ? active.label : data[data.length - 1]?.label}
            </Text>
            <Text variant="footnote" weight="bold">
              {formatValue(active ? active.value : (data[data.length - 1]?.value ?? 0))}
            </Text>
          </View>
        </View>
      </GestureDetector>

      {showLabels && (
        <View style={[styles.labels, { paddingHorizontal: PADDING.left }]}>
          {data.map((point, i) => (
            <Text
              key={`${point.label}-${i}`}
              variant="caption"
              color={activeIndex === i ? 'default' : 'muted'}
              weight={activeIndex === i ? 'bold' : 'medium'}
              style={styles.label}
            >
              {point.label}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  readout: {
    position: 'absolute',
    top: 0,
    right: 0,
    alignItems: 'flex-end',
    borderRadius: radius.xs,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  label: {
    flex: 1,
    textAlign: 'center',
  },
});
