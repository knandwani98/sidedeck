import { Redirect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Layout } from '@/components/Layout';
import { useDeckSession } from '@/session/DeckSession';
import { confirmForget } from '@/utils/confirmForget';

export default function SettingsScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const { screen, macName, forget } = useDeckSession();

  if (screen !== 'connected' && screen !== 'connecting') {
    return <Redirect href="/" />;
  }

  function onForget() {
    confirmForget(macName, () => {
      void forget().then(() => router.replace('/'));
    });
  }

  return (
    <Layout style={[styles.screen, landscape && styles.screenLandscape]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={styles.back} />
      </View>
      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.label}>{screen === 'connected' ? 'Connected Mac' : 'Paired Mac'}</Text>
          <Text style={styles.value}>{macName}</Text>
        </View>
        <Pressable accessibilityRole="button" style={styles.forgetButton} onPress={onForget}>
          <Text style={styles.forgetButtonText}>Forget {macName}</Text>
        </Pressable>
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
    overflow: 'hidden',
  },
  screenLandscape: {
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    minWidth: 64,
    paddingVertical: 4,
  },
  backText: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    color: '#F5F5F7',
    fontSize: 17,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    paddingTop: 24,
    gap: 16,
  },
  card: {
    backgroundColor: '#161618',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2C2C2E',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  label: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: '600',
  },
  value: {
    color: '#F5F5F7',
    fontSize: 20,
    fontWeight: '700',
  },
  forgetButton: {
    backgroundColor: '#2C2C2E',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  forgetButtonText: {
    color: '#FF453A',
    fontSize: 16,
    fontWeight: '600',
  },
});
