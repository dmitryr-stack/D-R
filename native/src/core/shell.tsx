import type { ReactNode } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

void SplashScreen.preventAutoHideAsync();

/** Loads the fonts of one app and keeps the splash screen until they are ready. A font error never blocks the app. */
export function Shell({ fonts, bar, children }: { fonts: Record<string, number>; bar: 'light' | 'dark'; children: ReactNode }) {
  const [loaded, error] = useFonts(fonts);
  const ready = loaded || !!error;
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return <GestureHandlerRootView style={{ flex: 1 }}><StatusBar style={bar} />{children}</GestureHandlerRootView>;
}
