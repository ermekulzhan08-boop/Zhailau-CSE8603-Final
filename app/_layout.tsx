import {SessionProvider} from '@/lib/session';
import {SavedProvider} from '@/lib/saved';

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { initI18n } from '@/i18n';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initI18n()
      .catch((error) => {
        console.error('Language initialization error:', error);
      })
      .finally(() => {
        setReady(true);
      });
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <ThemeProvider
      value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
    >
      <SessionProvider><SavedProvider><Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="modal"
          options={{ presentation: 'modal' }}
        />
      </Stack></SavedProvider></SessionProvider>

      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
