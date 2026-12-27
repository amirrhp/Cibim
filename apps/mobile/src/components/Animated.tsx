import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
/** Safe motion only: entering animations + useAnimatedStyle reading a shared value.
 * No useAnimatedReaction/runOnJS/JS functions in worklets (crashed Android build). */
const SPRING = { damping: 20, stiffness: 260, mass: 0.8 } as const;
export function PressableScale({ children, style, ...rest }: Omit<PressableProps,'children'|'style'> & { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion(); const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (<Pressable {...rest}
    onPressIn={(e)=>{ if(!reduced) scale.value=withSpring(0.98,SPRING); rest.onPressIn?.(e); }}
    onPressOut={(e)=>{ if(!reduced) scale.value=withSpring(1,SPRING); rest.onPressOut?.(e); }}>
    <Animated.View style={[style, animated]}>{children}</Animated.View></Pressable>);
}
export function FadeSlideIn({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  return <Animated.View style={[{flex:1},style]} entering={FadeIn.duration(reduced?0:220)}>{children}</Animated.View>;
}
export function ListItemIn({ index, children }: { index: number; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return <Animated.View entering={FadeIn.duration(reduced?0:240).delay(reduced?0:Math.min(index,6)*40)}>{children}</Animated.View>;
}
export { Animated, FadeIn };
