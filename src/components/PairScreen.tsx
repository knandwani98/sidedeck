import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type PairScreenProps = {
  status: string;
  permissionDenied?: boolean;
  forgetLabel?: string;
  onScan: () => void;
  onForget?: () => void;
};

export function PairScreen({
  status,
  permissionDenied = false,
  forgetLabel,
  onScan,
  onForget,
}: PairScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  function onPressScan() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onScan();
  }

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + (landscape ? 12 : 24),
          paddingBottom: insets.bottom + (landscape ? 16 : 28),
          paddingHorizontal: landscape ? 28 : 24,
        },
      ]}
    >
      <Text style={styles.brand}>SIDEDECK</Text>

      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={styles.copy}>
          <Text style={[styles.title, landscape && styles.titleLandscape]}>Pair with your Mac</Text>
          <Text style={[styles.subtitle, landscape && styles.subtitleLandscape]}>{status}</Text>
          {permissionDenied ? (
            <Text style={styles.permissionCopy}>
              SideDeck uses the camera to scan the Mac pairing code.
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={permissionDenied ? 'Allow camera' : 'Scan QR code'}
            style={({ pressed }) => [styles.scanButton, pressed && styles.pressed]}
            onPress={onPressScan}
          >
            <SymbolView
              name={{
                ios: 'qrcode.viewfinder',
                android: 'qr_code_scanner',
                web: 'qr_code_scanner',
              }}
              size={22}
              tintColor="#111113"
              style={styles.scanIcon}
            />
            <Text style={styles.scanButtonText}>
              {permissionDenied ? 'Allow camera' : 'Scan QR code'}
            </Text>
          </Pressable>

          {forgetLabel && onForget ? (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.forgetButton, pressed && styles.pressed]}
              onPress={onForget}
            >
              <Text style={styles.forgetButtonText}>{forgetLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  brand: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2.4,
    textAlign: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: 36,
  },
  bodyLandscape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  copy: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 32,
    fontWeight: '500',
    textAlign: 'center',
  },
  titleLandscape: {
    fontSize: 26,
  },
  subtitle: {
    color: '#A1A1A6',
    fontSize: 18,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 24,
  },
  subtitleLandscape: {
    fontSize: 16,
  },
  permissionCopy: {
    color: '#8E8E93',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 4,
  },
  actions: {
    alignItems: 'center',
    gap: 12,
  },
  scanButton: {
    minWidth: 220,
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  scanIcon: {
    width: 22,
    height: 22,
  },
  scanButtonText: {
    color: '#111113',
    fontSize: 17,
    fontWeight: '600',
  },
  forgetButton: {
    backgroundColor: '#2C2C2E',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  forgetButtonText: {
    color: '#FF453A',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});
