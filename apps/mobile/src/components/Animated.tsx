import React, { useEffect, useRef } from 'react';
import { Pressable, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  FadeIn, FadeInDown, runOnJS, useAnimatedReaction, useAnimatedStyle,
  useReducedMotion, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';

/** Premium-but-minimal motion: soft springs only, everything respects reduced-motion. */
export const SPRING = { damping: 18, stiffness: 220, mass: 0.9 } as const;
export const SPRING_SOFT = { damping: 22, stiffness: 160, mass: 1 } as const;

/** Press feedback: gentle spring scale-down. */
export function PressableScale({ children, style, ...rest }: Omit<PressableProps, 'children' | 'style'> & { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable {...rest}
      onPressIn={(e) => { if (!reduced) scale.value = withSpring(0.97, SPRING); rest.onPressIn?.(e); }}
      onPressOut={(e) => { if (!reduced) scale.value = withSpring(1, SPRING); rest.onPressOut?.(e); }}>
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Screen/tab content entrance: fade + slight rise, spring-settled. */
export function FadeSlideIn({ children, style, delay = 0 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View style={[{ flex: 1 }, style]}
      entering={reduced ? FadeIn.duration(0) : FadeInDown.delay(delay).springify().damping(20).stiffness(180)}>
      {children}
    </Animated.View>
  );
}

/** List row entrance, staggered but capped so long lists stay calm. */
export function ListItemIn({ index, children }: { index: number; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? FadeIn.duration(0)
      : FadeInDown.delay(Math.min(index, 8) * 35).springify().damping(22).stiffness(200)}>
      {children}
    </Animated.View>
  );
}

/**
 * Animated number: springs between values and re-renders through the caller's
 * formatter (locale digits/currency stay exact at rest).
 */
export function AnimatedNumber({ value, format, style }: {
  value: number; format: (n: number) => string; style?: StyleProp<TextStyle>;
}) {
  const reduced = useReducedMotion();
  const animated = useSharedValue(value);
  const [display, setDisplay] = React.useState(() => format(value));
  const formatRef = useRef(format);
  formatRef.current = format;
  useEffect(() => {
    animated.value = reduced ? value : withSpring(value, SPRING_SOFT);
  }, [value, reduced, animated]);
  useAnimatedReaction(
    () => animated.value,
    (current, previous) => {
      if (current !== previous) runOnJS(setDisplay)(formatRef.current(Math.round(current)));
    },
  );
  return <Animated.Text style={style}>{display}</Animated.Text>;
}

/** Small spring scale for selected tab / FAB state changes. */
export function useSpringScale(active: boolean, activeScale = 1.08) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(active ? activeScale : 1);
  useEffect(() => {
    scale.value = reduced ? (active ? activeScale : 1) : withSpring(active ? activeScale : 1, SPRING);
  }, [active, activeScale, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

export { Animated, FadeIn, withSpring, withTiming };
