import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import { Shell } from '@/core/shell';
import { CaseTabs } from '@/core/tabs';
import { useLang } from '@/core/i18n';
import { C, useSaved } from '@/cases/dance';

export default function Layout() {
  const { t } = useLang();
  const { ids } = useSaved();
  return (
    <Shell bar="light" fonts={{ Golos: GolosText_400Regular, GolosBold: GolosText_600SemiBold, Sofia: SofiaSansExtraCondensed_800ExtraBold }}>
      <CaseTabs skin={{ bar: C.white, ink: '#75607b', on: C.violet, pill: C.mist }} tabs={[
        { name: 'index', title: t('Woche', 'Week', 'Неделя'), sf: 'figure.dance', md: 'calendar_view_week' },
        { name: 'vorgemerkt', title: t('Vorgemerkt', 'Saved', 'Отмечено'), sf: 'bookmark', md: 'bookmark', badge: ids.length },
        { name: 'studio', title: 'Studio', sf: 'mappin.and.ellipse', md: 'location_on' },
      ]} />
    </Shell>
  );
}
