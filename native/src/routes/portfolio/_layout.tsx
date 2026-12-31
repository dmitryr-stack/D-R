import { FiraSansCondensed_800ExtraBold } from '@expo-google-fonts/fira-sans-condensed/800ExtraBold';
import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { GolosText_800ExtraBold } from '@expo-google-fonts/golos-text/800ExtraBold';
import { Jost_500Medium } from '@expo-google-fonts/jost/500Medium';
import { Oranienbaum_400Regular } from '@expo-google-fonts/oranienbaum/400Regular';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import { Tinos_400Regular } from '@expo-google-fonts/tinos/400Regular';
import { Tinos_700Bold_Italic } from '@expo-google-fonts/tinos/700Bold_Italic';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Stack } from 'expo-router';
import { Shell } from '@/core/shell';

export default function Layout() {
  return (
    <Shell bar="light" fonts={{ Golos: GolosText_400Regular, GolosBold: GolosText_600SemiBold, GolosBlack: GolosText_800ExtraBold, FiraBlack: FiraSansCondensed_800ExtraBold, JostMedium: Jost_500Medium, Oranienbaum: Oranienbaum_400Regular, Sofia: SofiaSansExtraCondensed_800ExtraBold, Unbounded: Unbounded_600SemiBold, Tinos: Tinos_400Regular, TinosItalic: Tinos_700Bold_Italic }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(start)" />
        <Stack.Screen name="fall" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, sheetCornerRadius: 30 }} />
      </Stack>
    </Shell>
  );
}
