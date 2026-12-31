import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeckSessionProvider } from '@/session/DeckSession';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DeckSessionProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#1C1C1E' },
          }}
        />
        <StatusBar style="light" />
      </DeckSessionProvider>
    </SafeAreaProvider>
  );
}
