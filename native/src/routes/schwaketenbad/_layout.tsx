import { FiraSansCondensed_400Regular } from '@expo-google-fonts/fira-sans-condensed/400Regular';
import { FiraSansCondensed_600SemiBold } from '@expo-google-fonts/fira-sans-condensed/600SemiBold';
import { FiraSansCondensed_800ExtraBold } from '@expo-google-fonts/fira-sans-condensed/800ExtraBold';
import { Shell } from '@/core/shell';
import { CaseTabs } from '@/core/tabs';
import { useLang } from '@/core/i18n';
import { C } from '@/cases/schwaketenbad';

export default function Layout() {
  const { t } = useLang();
  return (
    <Shell bar="light" fonts={{ Fira: FiraSansCondensed_400Regular, FiraBold: FiraSansCondensed_600SemiBold, FiraBlack: FiraSansCondensed_800ExtraBold }}>
      <CaseTabs skin={{ bar: C.white, ink: '#5B7583', on: C.blue, pill: C.soft }} tabs={[
        { name: 'index', title: t('Heute', 'Today', 'Сегодня'), sf: 'figure.pool.swim', md: 'pool' },
        { name: 'kurse', title: t('Kurse', 'Courses', 'Курсы'), sf: 'calendar', md: 'event' },
        { name: 'bad', title: t('Anfahrt', 'Visit', 'Как добраться'), sf: 'mappin.and.ellipse', md: 'location_on' },
      ]} />
    </Shell>
  );
}
