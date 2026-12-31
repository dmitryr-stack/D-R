import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** The quiet gradient behind every header: neighbouring tones of one hue, light falling from the top left. */
export function Field({ colors, style, children }: { colors: readonly [string, string, ...string[]]; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <LinearGradient colors={colors} start={{ x: 0.1, y: 0 }} end={{ x: 0.75, y: 1 }} style={style}>{children}</LinearGradient>;
}
