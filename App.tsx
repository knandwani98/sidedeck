import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import SideDeckLink from './modules/side-deck-link/src/SideDeckLinkModule';
import { parsePairingPayload } from './src/pairing';

const PAIRING_KEY = 'sidedeck.pairing';
const DEVICE_KEY = 'sidedeck.deviceId';

type ScreenState = 'loading' | 'scan' | 'connecting' | 'connected';

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [screen, setScreen] = useState<ScreenState>('loading');
  const [status, setStatus] = useState('Looking for a saved pairing…');
  const [macName, setMacName] = useState('Mac');
  const [muted, setMuted] = useState<boolean | null>(null);
  const scanned = useRef(false);

  useEffect(() => {
    void restore();
    return () => {
      SideDeckLink.disconnect();
    };
  }, []);

  async function restore() {
    const saved = await SecureStore.getItemAsync(PAIRING_KEY);
    if (!saved) {
      setScreen('scan');
      setStatus('Scan the QR code on SideDeck Companion.');
      return;
    }
    await connectWith(saved);
  }

  async function deviceId() {
    const existing = await SecureStore.getItemAsync(DEVICE_KEY);
    if (existing) return existing;
    const created = `iphone-${Date.now()}`;
    await SecureStore.setItemAsync(DEVICE_KEY, created);
    return created;
  }

  async function connectWith(pairingJSON: string) {
    setScreen('connecting');
    setStatus('Connecting to the Mac…');
    try {
      const welcome = await SideDeckLink.connect(pairingJSON, await deviceId());
      setMacName(welcome.macName);
      setMuted(null);
      setScreen('connected');
      setStatus(`Connected to ${welcome.macName}`);
    } catch (error) {
      setScreen('scan');
      setStatus(error instanceof Error ? error.message : 'Could not connect.');
      scanned.current = false;
    }
  }

  async function onScanned(data: string) {
    if (scanned.current || screen !== 'scan') return;
    scanned.current = true;
    try {
      parsePairingPayload(data);
      await SecureStore.setItemAsync(PAIRING_KEY, data);
      await connectWith(data);
    } catch (error) {
      scanned.current = false;
      setStatus(error instanceof Error ? error.message : 'Could not read that QR code.');
    }
  }

  async function toggleMute() {
    try {
      const state = await SideDeckLink.mute();
      setMuted(state.mute);
      setStatus(state.mute ? 'Mac is muted' : 'Mac is unmuted');
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Mute failed.');
    }
  }

  async function forget() {
    SideDeckLink.disconnect();
    await SecureStore.deleteItemAsync(PAIRING_KEY);
    scanned.current = false;
    setMuted(null);
    setScreen('scan');
    setStatus('Scan the QR code on SideDeck Companion.');
  }

  if (screen === 'loading' || screen === 'connecting') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
        <Text style={styles.status}>{status}</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (screen === 'connected') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>{macName}</Text>
        <Text style={styles.status}>{status}</Text>
        <Pressable style={styles.button} onPress={() => void toggleMute()}>
          <Text style={styles.buttonText}>{muted ? 'Unmute' : 'Mute'}</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => void forget()}>
          <Text style={styles.secondaryText}>Forget this Mac</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (!permission) {
    return <View style={styles.centered} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Camera needed</Text>
        <Text style={styles.status}>SideDeck uses the camera to scan the Mac pairing code.</Text>
        <Pressable style={styles.button} onPress={() => void requestPermission()}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => void onScanned(data)}
      />
      <View style={styles.footer}>
        <Text style={styles.footerTitle}>Pair with your Mac</Text>
        <Text style={styles.footerStatus}>{status}</Text>
      </View>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  footer: {
    padding: 24,
    backgroundColor: '#111',
    gap: 8,
  },
  footerTitle: { fontSize: 24, fontWeight: '600', color: '#fff' },
  footerStatus: { fontSize: 16, color: '#ddd', textAlign: 'center' },
  centered: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  title: { fontSize: 24, fontWeight: '600', color: '#111' },
  status: { fontSize: 16, color: '#444', textAlign: 'center' },
  button: {
    backgroundColor: '#111',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  secondary: { padding: 8 },
  secondaryText: { color: '#444', fontSize: 16 },
});
