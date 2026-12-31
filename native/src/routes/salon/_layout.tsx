import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { Oranienbaum_400Regular } from '@expo-google-fonts/oranienbaum/400Regular';
import { Shell } from '@/core/shell';
import { CaseTabs } from '@/core/tabs';
import { useLang } from '@/core/i18n';
import { C, useNote } from '@/cases/salon';

export default function Layout() {
  const { t } = useLang();
  const { ids } = useNote();
  return (
    <Shell bar="light" fonts={{ Golos: GolosText_400Regular, GolosBold: GolosText_600SemiBold, Oranienbaum: Oranienbaum_400Regular }}>
      <CaseTabs skin={{ bar: C.white, ink: '#80606b', on: C.wine, pill: C.rose }} tabs={[
        { name: 'index', title: t('Preise', 'Prices', 'Цены'), sf: 'scissors', md: 'content_cut' },
        { name: 'zettel', title: t('Zettel', 'Note', 'Список'), sf: 'list.clipboard', md: 'receipt_long', badge: ids.length },
        { name: 'salon', title: 'Salon', sf: 'mappin.and.ellipse', md: 'storefront' },
      ]} />
    </Shell>
  );
}
