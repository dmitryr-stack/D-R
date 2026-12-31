import { CaseTabs } from '@/core/tabs';
import { useLang } from '@/core/i18n';
import { C } from '@/cases/portfolio';

export default function Layout() {
  const { t } = useLang();
  return (
    <CaseTabs skin={{ bar: C.night, ink: '#aab6ca', on: C.cream, pill: C.navy }} tabs={[
      { name: 'index', title: t('Plakate', 'Posters', 'Плакаты'), sf: 'rectangle.portrait.on.rectangle.portrait', md: 'view_carousel' },
      { name: 'live', title: t('Jetzt', 'Now', 'Сейчас'), sf: 'waveform.path.ecg', md: 'monitor_heart' },
    ]} />
  );
}
