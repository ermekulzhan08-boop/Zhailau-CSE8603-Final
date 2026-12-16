import {useLocalized} from '@/lib/localize';

import { Tabs } from 'expo-router';
import { useAppTranslation } from '@/i18n';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { t } = useAppTranslation();
  const {L}=useLocalized();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, focused }) => (
            <IconSymbol size={28} name="house.fill" color={typeof color === 'string' ? color : focused ? Colors[colorScheme ?? 'light'].tint : '#777A63'} />
          ),
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          title: t('tabs.map'),
          tabBarIcon: ({ color, focused }) => (
            <IconSymbol size={28} name="map.fill" color={typeof color === 'string' ? color : focused ? Colors[colorScheme ?? 'light'].tint : '#777A63'} />
          ),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: L("Профиль"),
          tabBarIcon: ({ color, focused }) => (
            <IconSymbol size={28} name="paperplane.fill" color={typeof color === 'string' ? color : focused ? Colors[colorScheme ?? 'light'].tint : '#777A63'} />
          ),
        }}
      />
    </Tabs>
  );
}