import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { duration, radius } from '@/theme/tokens';

import { Text } from './Text';

export interface ProgressBarProps {
  /** 0 → 1. Values outside the range are clamped. */
  value: number;
  height?: number;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'sale';
  track?: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({ value, height = 6, tone = 'primary', track, style }: ProgressBarProps) {
  const theme = useTheme();
  const progress = useSharedValue(0);
  const clamped = Math.max(0, Math.min(1, value));

  useEffect(() => {
    progress.value = theme.reduceMotion
      ? clamped
      : withTiming(clamped, { duration: duration.slow, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress, theme.reduceMotion]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const color = {
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
    sale: theme.colors.sale,
  }[tone];

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(clamped * 100), min: 0, max: 100 }}
      style={[
        { height, borderRadius: radius.pill, backgroundColor: track ?? theme.colors.surfaceSunken, overflow: 'hidden' },
        style,
      ]}
    >
      <Animated.View style={[{ height: '100%', borderRadius: radius.pill, backgroundColor: color }, fill]} />
    </View>
  );
}

/**
 * Ring gauge used on the dashboard for objectives.
 * Drawn with SVG stroke-dash rather than nested views so it stays crisp at
 * any size and can be animated without layout work.
 */
export function ProgressRing({
  value,
  size = 72,
  thickness = 7,
  label,
  tone = 'primary',
}: {
  value: number;
  size?: number;
  thickness?: number;
  label?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
}) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;

  const color = {
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
  }[tone];

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={theme.colors.surfaceSunken}
          strokeWidth={thickness}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference * clamped} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text variant="footnote" weight="bold">
        {Math.round(clamped * 100)}%
      </Text>
      {label && (
        <Text variant="caption" color="muted">
          {label}
        </Text>
      )}
    </View>
  );
}

/**
 * Three-dot loader. Deliberately not a spinner: a spinner implies an unknown
 * wait, these dots read as “almost there”.
 */
export function DotsLoader({ color, size = 7 }: { color?: string; size?: number }) {
  const theme = useTheme();
  const dots = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  useEffect(() => {
    dots.forEach((dot, i) => {
      dot.value = withRepeat(
        withSequence(
          withTiming(0, { duration: i * 140 }),
          withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 320, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: (2 - i) * 140 }),
        ),
        -1,
        false,
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={{ flexDirection: 'row', gap: size * 0.7, alignItems: 'center' }}>
      {dots.map((dot, i) => (
        <Dot key={i} progress={dot} size={size} color={color ?? theme.colors.primary} />
      ))}
    </View>
  );
}

function Dot({
  progress,
  size,
  color,
}: {
  progress: { value: number };
  size: number;
  color: string;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.35 + progress.value * 0.65,
    transform: [{ translateY: -progress.value * size * 0.6 }],
  }));
  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]}
    />
  );
}
