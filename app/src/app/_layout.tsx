// The root of the app: loads fonts, opens the database (running migrations
// first), asks for a language on first launch, then shows the screens.
import { Mukta_400Regular, Mukta_500Medium, Mukta_600SemiBold, Mukta_700Bold } from '@expo-google-fonts/mukta';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { Platform } from 'react-native';
import { Loading } from '../components/ui';
import { Welcome } from '../components/Welcome';
import { DB_NAME, migrate } from '../lib/db';
import { LangProvider, useT } from '../lib/lang';
import { color, font } from '../lib/theme';

// Web only: show a focus ring for keyboard users (Tab key), not after a mouse click.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    *:focus { outline: none; }
    *:focus-visible { outline: 3px solid ${color.accent}; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  `;
  document.head.appendChild(style);
}

function AppStack() {
  const { t } = useT();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.bg },
        headerShadowVisible: false,
        headerTintColor: color.accentDeep,
        headerTitleStyle: { fontFamily: font.bold, fontSize: 20, color: color.ink },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: color.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="prescription/new" options={{ title: t.screens.newPrescription }} />
      <Stack.Screen name="prescription/[id]" options={{ title: t.screens.prescription }} />
      <Stack.Screen name="medicine/[id]" options={{ title: t.screens.medicine }} />
      <Stack.Screen name="bill/[id]" options={{ title: t.screens.bill }} />
      <Stack.Screen name="record/[id]" options={{ title: t.screens.record }} />
      <Stack.Screen name="report/new" options={{ title: t.screens.readReport }} />
      <Stack.Screen name="meal/[id]" options={{ title: t.screens.meal }} />
      <Stack.Screen name="profile" options={{ title: t.screens.profile }} />
      <Stack.Screen name="summary" options={{ title: t.screens.summary }} />
      <Stack.Screen name="settings" options={{ title: t.screens.settings }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Mukta_400Regular, Mukta_500Medium, Mukta_600SemiBold, Mukta_700Bold });
  if (!fontsLoaded) return <Loading />;

  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
        <StatusBar style="dark" />
        <LangProvider chooser={(choose) => <Welcome onChoose={choose} />}>
          <AppStack />
        </LangProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
