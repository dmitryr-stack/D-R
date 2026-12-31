import { NativeTabs, type NativeTabsProps } from 'expo-router/native-tabs';

export type Tab = { name: string; title: string; sf: string; md: string; badge?: number };
export type TabSkin = { bar: string; ink: string; on: string; pill: string };

/** The system tab bar: Liquid Glass on iOS 26 and later, Material 3 on Android. */
export function CaseTabs({ tabs, skin }: { tabs: Tab[]; skin: TabSkin }) {
  return (
    <NativeTabs backgroundColor={skin.bar} tintColor={skin.on} indicatorColor={skin.pill} iconColor={{ default: skin.ink, selected: skin.on }}
      labelStyle={{ default: { color: skin.ink }, selected: { color: skin.on } } as NativeTabsProps['labelStyle']}>
      {tabs.map((x) => (
        <NativeTabs.Trigger key={x.name} name={x.name}>
          <NativeTabs.Trigger.Label>{x.title}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={x.sf as never} md={x.md as never} />
          {x.badge ? <NativeTabs.Trigger.Badge>{String(x.badge)}</NativeTabs.Trigger.Badge> : null}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
