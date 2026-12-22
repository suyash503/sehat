// The root of the app: loads fonts, opens the database (running migrations
// first), then shows the screens. Every screen below can use the database.
import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
} from '@expo-google-fonts/instrument-sans';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { Platform } from 'react-native';
import { Loading } from '../components/ui';
import { DB_NAME, migrate } from '../lib/db';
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

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SchibstedGrotesk_700Bold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    DMMono_400Regular,
    DMMono_500Medium,
  });
  if (!fontsLoaded) return <Loading />;

  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: color.paper },
            headerShadowVisible: false,
            headerTintColor: color.accentDeep,
            headerTitleStyle: { fontFamily: font.display, fontSize: 20, color: color.ink },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: color.paper },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="prescription/new" options={{ title: 'New prescription' }} />
          <Stack.Screen name="prescription/[id]" options={{ title: 'Prescription' }} />
          <Stack.Screen name="medicine/[id]" options={{ title: 'Medicine' }} />
          <Stack.Screen name="bill/[id]" options={{ title: 'Bill' }} />
          <Stack.Screen name="record/[id]" options={{ title: 'History entry' }} />
          <Stack.Screen name="meal/[id]" options={{ title: 'Meal' }} />
          <Stack.Screen name="profile" options={{ title: 'About him' }} />
          <Stack.Screen name="summary" options={{ title: 'Doctor summary' }} />
        </Stack>
      </SQLiteProvider>
    </Suspense>
  );
}
