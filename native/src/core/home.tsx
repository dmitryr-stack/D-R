import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from './i18n';
import { Tap, Txt } from './ui';

// Inside the D | R portfolio every case lives under its own path. As a standalone app it starts at the root.
export const inPortfolio = Constants.expoConfig?.extra?.caseId === 'portfolio';
export const go = (caseId: string, path: string) => router.push(((inPortfolio ? '/' + caseId : '') + path) as never);

/** The way back to the poster. Shown only inside the portfolio. */
export function Home({ color }: { color: string }) {
  const { t } = useLang();
  const safe = useSafeAreaInsets();
  if (!inPortfolio) return null;
  return (
    <Tap onPress={() => (router.canDismiss() ? router.dismissTo('/') : router.replace('/'))} accessibilityLabel={t('Zurück zu D | R', 'Back to D | R', 'Назад к D | R')}
      style={{ position: 'absolute', zIndex: 10, top: safe.top + 4, right: 10, minWidth: 56, alignItems: 'center' }}>
      <Txt size={20} color={color} style={{ fontWeight: '600', letterSpacing: 1 }}>D | R</Txt>
    </Tap>
  );
}
