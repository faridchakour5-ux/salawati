import * as Haptics from 'expo-haptics';
import React, { useCallback } from 'react';
import { Platform, Pressable as RNPressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { duration, spring } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How far the element shrinks while held. 1 disables the effect. */
  scaleTo?: number;
  /** Dim the element alongside the scale — good for large surfaces. */
  dimTo?: number;
  haptic?: 'none' | 'light' | 'medium' | 'success';
}

/**
 * The app's universal press affordance.
 *
 * Native `TouchableOpacity` fades on a JS timer; this drives a spring on the
 * UI thread instead, so the feedback stays at 60 fps even when the JS thread
 * is busy rendering a long list.
 */
export function PressableScale({
  children,
  style,
  scaleTo = 0.965,
  dimTo = 1,
  haptic = 'light',
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableScaleProps) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - progress.value * (1 - scaleTo) }],
    opacity: 1 - progress.value * (1 - dimTo),
  }));

  const handlePressIn = useCallback<NonNullable<PressableProps['onPressIn']>>(
    (event) => {
      progress.value = theme.reduceMotion ? 0 : withSpring(1, spring.press);
      onPressIn?.(event);
    },
    [onPressIn, progress, theme.reduceMotion],
  );

  const handlePressOut = useCallback<NonNullable<PressableProps['onPressOut']>>(
    (event) => {
      progress.value = withTiming(0, { duration: duration.fast });
      onPressOut?.(event);
    },
    [onPressOut, progress],
  );

  const handlePress = useCallback<NonNullable<PressableProps['onPress']>>(
    (event) => {
      if (haptic !== 'none' && Platform.OS !== 'web') {
        const style =
          haptic === 'medium'
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Light;
        if (haptic === 'success') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          void Haptics.impactAsync(style);
        }
      }
      onPress?.(event);
    },
    [haptic, onPress],
  );

  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: false }}
      style={[style, animatedStyle, disabled && { opacity: 0.45 }]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
