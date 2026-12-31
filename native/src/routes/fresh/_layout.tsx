import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Shell } from '@/core/shell';
import { SheetStack } from '@/core/sheets';

export default function Layout() {
  return <Shell bar="light" fonts={{ Golos: GolosText_400Regular, GolosBold: GolosText_600SemiBold, Unbounded: Unbounded_600SemiBold }}><SheetStack sheets={['karte', 'cafe']} /></Shell>;
}
