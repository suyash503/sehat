// The five bottom tabs. Five is the most a bottom bar should hold.
// Each tab screen draws its own large title, so the bar at the top is hidden.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { IconName } from '../../components/ui';
import { useT } from '../../lib/lang';
import { color, font } from '../../lib/theme';

const TABS: { name: string; key: 'today' | 'medicines' | 'diet' | 'bills' | 'history'; icon: IconName; iconOn: IconName }[] = [
  { name: 'index', key: 'today', icon: 'sunny-outline', iconOn: 'sunny' },
  { name: 'medicines', key: 'medicines', icon: 'medkit-outline', iconOn: 'medkit' },
  { name: 'diet', key: 'diet', icon: 'restaurant-outline', iconOn: 'restaurant' },
  { name: 'bills', key: 'bills', icon: 'wallet-outline', iconOn: 'wallet' },
  { name: 'history', key: 'history', icon: 'folder-open-outline', iconOn: 'folder-open' },
];

export default function TabsLayout() {
  const { t } = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: color.surface, borderTopColor: color.line, height: 70, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 13 },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t.tabs[tab.key],
            tabBarIcon: ({ focused, color: c }) => <Ionicons name={focused ? tab.iconOn : tab.icon} size={26} color={String(c)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
