import { Tabs } from 'expo-router/js-tabs';
import type { Tab, TabSkin } from './tabs';
export type { Tab, TabSkin } from './tabs';

/** Browser preview only: the phones use the system tab bar from tabs.tsx. */
export function CaseTabs({ tabs, skin }: { tabs: Tab[]; skin: TabSkin }) {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: skin.on, tabBarInactiveTintColor: skin.ink, tabBarIconStyle: { display: 'none' }, tabBarLabelPosition: 'beside-icon',
      tabBarStyle: { backgroundColor: skin.bar, borderTopWidth: 0, height: 64 }, tabBarItemStyle: { justifyContent: 'center' }, tabBarLabelStyle: { fontSize: 15, fontWeight: '700', lineHeight: 22 } }}>
      {tabs.map((x) => <Tabs.Screen key={x.name} name={x.name} options={{ title: x.title, ...(x.badge ? { tabBarLabel: `${x.title} ${x.badge}` } : {}) }} />)}
    </Tabs>
  );
}
