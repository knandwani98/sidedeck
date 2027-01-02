import { CameraView, type CameraType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ScanScreenProps = {
  status: string;
  onScanned: (data: string) => void;
  onClose: () => void;
  forgetLabel?: string;
  onForget?: () => void;
};

type ScanPermissionScreenProps = {
  onAllow: () => void;
};

type ScanStatusScreenProps = {
  status: string;
  actionLabel?: string;
  onAction?: () => void;
};

const CONTROL = 48;
const CONTROL_GAP = 12;

export function ScanScreen({ status, onScanned, onClose, forgetLabel, onForget }: ScanScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [facing, setFacing] = useState<CameraType>('back');
  const [torch, setTorch] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const cameraRadius = landscape ? 28 : 36;
  const cameraBottom = Math.max(insets.bottom, landscape ? 10 : 8);

  function tap() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function toggleMenu() {
    tap();
    setMenuOpen((open) => !open);
  }

  function closeCamera() {
    tap();
    onClose();
  }

  function toggleTorch() {
    if (facing !== 'back') return;
    tap();
    setTorch((on) => !on);
  }

  function flipCamera() {
    tap();
    setTorch(false);
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={[styles.header, landscape && styles.headerLandscape]}>
        <Text style={[styles.title, landscape && styles.titleLandscape]}>Pair with your Mac</Text>
        <Text style={[styles.subtitle, landscape && styles.subtitleLandscape]} numberOfLines={2}>
          {status}
        </Text>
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

      <View
        style={[
          styles.cameraCard,
          landscape ? styles.cameraCardLandscape : styles.cameraCardPortrait,
          {
            marginHorizontal: landscape ? 12 : 8,
            marginBottom: cameraBottom,
            borderRadius: cameraRadius,
          },
        ]}
      >
        <CameraView
          style={styles.camera}
          facing={facing}
          enableTorch={torch && facing === 'back'}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => onScanned(data)}
        />

        {menuOpen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss camera options"
            style={styles.dismissCatcher}
            onPress={() => setMenuOpen(false)}
          />
        ) : null}

        <View pointerEvents="box-none" style={styles.toolbar}>
          <CircleButton label="Close camera" onPress={closeCamera}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor="#F5F5F7"
              style={styles.symbol}
            />
          </CircleButton>
          <View style={styles.menuStack}>
            {menuOpen ? (
              <>
                <CircleButton
                  label={torch ? 'Turn flashlight off' : 'Turn flashlight on'}
                  disabled={facing !== 'back'}
                  onPress={toggleTorch}
                >
                  <SymbolView
                    name={{
                      ios: torch ? 'flashlight.on.fill' : 'flashlight.off.fill',
                      android: torch ? 'flash_on' : 'flash_off',
                      web: torch ? 'flash_on' : 'flash_off',
                    }}
                    size={22}
                    tintColor={facing !== 'back' ? '#636366' : torch ? '#FFD60A' : '#F5F5F7'}
                    style={styles.symbol}
                  />
                </CircleButton>
                <CircleButton label="Flip camera" onPress={flipCamera}>
                  <SymbolView
                    name={{
                      ios: 'arrow.triangle.2.circlepath.camera',
                      android: 'cameraswitch',
                      web: 'cameraswitch',
                    }}
                    size={22}
                    tintColor="#F5F5F7"
                    style={styles.symbol}
                  />
                </CircleButton>
              </>
            ) : null}

            <CircleButton
              label={menuOpen ? 'Close camera options' : 'Camera options'}
              onPress={toggleMenu}
            >
              <SymbolView
                name={
                  menuOpen
                    ? { ios: 'xmark', android: 'close', web: 'close' }
                    : { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }
                }
                size={menuOpen ? 20 : 22}
                tintColor="#F5F5F7"
                style={styles.symbol}
              />
            </CircleButton>
          </View>
        </View>
      </View>
    </View>
  );
}

export function ScanPermissionScreen({ onAllow }: ScanPermissionScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, styles.centered, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Text style={styles.brand}>SIDEDECK</Text>
      <Text style={styles.title}>Camera needed</Text>
      <Text style={styles.permissionCopy}>SideDeck uses the camera to scan the Mac pairing code.</Text>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.allowButton, pressed && styles.pressed]}
        onPress={onAllow}
      >
        <Text style={styles.allowText}>Allow camera</Text>
      </Pressable>
    </View>
  );
}

export function ScanStatusScreen({ status, actionLabel, onAction }: ScanStatusScreenProps) {
  return (
    <View style={[styles.screen, styles.centered]}>
      <ActivityIndicator color="#F5F5F7" />
      <Text style={styles.subtitle}>{status}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.forgetButton, pressed && styles.pressed]}
          onPress={onAction}
        >
          <Text style={styles.forgetButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CircleButton({
  children,
  label,
  disabled = false,
  onPress,
}: {
  children: ReactNode;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.circle,
        pressed && !disabled && styles.pressed,
        disabled && styles.circleDisabled,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  headerLandscape: {
    flex: 0,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 4,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 28,
    fontWeight: '500',
    textAlign: 'center',
  },
  titleLandscape: {
    fontSize: 22,
  },
  subtitle: {
    color: '#A1A1A6',
    fontSize: 18,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 24,
  },
  subtitleLandscape: {
    fontSize: 15,
  },
  cameraCard: {
    overflow: 'hidden',
    backgroundColor: '#111113',
  },
  cameraCardPortrait: {
    flex: 1.7,
  },
  cameraCardLandscape: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  dismissCatcher: {
    ...StyleSheet.absoluteFill,
  },
  toolbar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  menuStack: {
    alignItems: 'center',
    gap: CONTROL_GAP,
  },
  circle: {
    width: CONTROL,
    height: CONTROL,
    borderRadius: CONTROL / 2,
    backgroundColor: 'rgba(28, 28, 30, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.7,
  },
  symbol: {
    width: 22,
    height: 22,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  brand: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2.4,
  },
  permissionCopy: {
    color: '#A1A1A6',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  allowButton: {
    marginTop: 8,
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 24,
  },
  allowText: {
    color: '#111113',
    fontSize: 17,
    fontWeight: '600',
  },
  forgetButton: {
    marginTop: 8,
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
});
