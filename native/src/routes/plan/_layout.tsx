import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { GolosText_800ExtraBold } from '@expo-google-fonts/golos-text/800ExtraBold';
import { Shell } from '@/core/shell';
import { CaseTabs } from '@/core/tabs';
import { useLang } from '@/core/i18n';
import { C } from '@/cases/plan';

export default function Layout() {
  const { t } = useLang();
  return (
    <Shell bar="light" fonts={{ Golos: GolosText_400Regular, GolosBold: GolosText_600SemiBold, GolosBlack: GolosText_800ExtraBold }}>
      <CaseTabs skin={{ bar: C.white, ink: '#6B6485', on: C.violet, pill: C.mist }} tabs={[
        { name: 'index', title: t('Tag', 'Day', 'День'), sf: 'list.bullet.rectangle', md: 'view_agenda' },
        { name: 'woche', title: t('Woche', 'Week', 'Неделя'), sf: 'calendar', md: 'calendar_view_week' },
        { name: 'bericht', title: t('Bericht', 'Report', 'Отчёт'), sf: 'chart.bar.xaxis', md: 'bar_chart' },
      ]} />
    </Shell>
  );
}
