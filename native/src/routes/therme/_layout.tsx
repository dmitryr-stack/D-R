import { Jost_400Regular } from '@expo-google-fonts/jost/400Regular';
import { Jost_500Medium } from '@expo-google-fonts/jost/500Medium';
import { Jost_600SemiBold } from '@expo-google-fonts/jost/600SemiBold';
import { Shell } from '@/core/shell';
import { SheetStack } from '@/core/sheets';

export default function Layout() {
  return <Shell bar="light" fonts={{ Jost: Jost_400Regular, JostMedium: Jost_500Medium, JostBold: Jost_600SemiBold }}><SheetStack sheets={['angebote', 'anfahrt']} /></Shell>;
}
