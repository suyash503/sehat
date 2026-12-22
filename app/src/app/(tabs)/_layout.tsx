// The five bottom tabs. Five is the most a bottom bar should hold.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { IconName } from '../../components/ui';
import { color, font } from '../../lib/theme';

const TABS: { name: string; title: string; icon: IconName; iconOn: IconName }[] = [
  { name: 'index', title: 'Today', icon: 'today-outline', iconOn: 'today' },
  { name: 'medicines', title: 'Medicines', icon: 'medkit-outline', iconOn: 'medkit' },
  { name: 'diet', title: 'Diet', icon: 'restaurant-outline', iconOn: 'restaurant' },
  { name: 'bills', title: 'Bills', icon: 'receipt-outline', iconOn: 'receipt' },
  { name: 'history', title: 'History', icon: 'time-outline', iconOn: 'time' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: color.paper },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: font.display, fontSize: 22, color: color.ink },
        tabBarActiveTintColor: color.accentDeep,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: color.surface, borderTopColor: color.rule, height: 68, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: font.bodyMedium, fontSize: 13 },
        sceneStyle: { backgroundColor: color.paper },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused, color: c }) => <Ionicons name={focused ? t.iconOn : t.icon} size={26} color={String(c)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
