import { useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { Easing, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassKey } from '@/components/GlassKey';
import { Layout } from '@/components/Layout';
import { PairScreen } from '@/components/PairScreen';
import { ScanScreen, ScanStatusScreen } from '@/components/ScanScreen';
import { useDeckSession } from '@/session/DeckSession';
import { confirmForget } from '@/utils/confirmForget';
import type { DeckButton, MacState } from '../../modules/side-deck-link/src/SideDeckLink.types';

const GRID_COLS = 5;
const GRID_ROWS = 3;
const GRID_SLOTS = GRID_COLS * GRID_ROWS;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const { screen, status, macName, paired, buttons, macState, onScanned, pressButton, forget } = useDeckSession();

  function onForgetPress() {
    confirmForget(macName, () => void forget());
  }

  if (screen !== 'scan' && cameraOpen) {
    setCameraOpen(false);
  }

  async function openScanner() {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setPermissionDenied(true);
        return;
      }
    }
    setPermissionDenied(false);
    setCameraOpen(true);
  }

  if (screen === 'loading' || screen === 'connecting') {
    return (
      <ScanStatusScreen
        status={status}
        actionLabel={screen === 'connecting' ? `Forget ${macName}` : undefined}
        onAction={screen === 'connecting' ? onForgetPress : undefined}
      />
    );
  }

  if (screen === 'connected') {
    const deckButtons =
      buttons.length > 0
        ? buttons
        : [{
          id: 'mute',
          slot: 0,
          label: 'Mute',
          color: '#3A3A3C',
          icon: { kind: 'symbol', ref: 'speaker.slash.fill' },
          onAppearance: {
            label: 'Unmute',
            color: '#3A3A3C',
            icon: { kind: 'symbol', ref: 'speaker.wave.2.fill' },
          },
          activeWhen: 'mute',
        }];
    const slots = Array.from({ length: GRID_SLOTS }, (_, slot) =>
      deckButtons.find((button) => button.slot === slot)
    );
    const gap = 8;
    const padX = landscape ? 24 : 14;
    const padY = landscape ? 20 : 24;
    const gridWidth = width - padX * 2;
    const gridHeight = height - padY * 2;
    const keyFromWidth = Math.floor((gridWidth - gap * (GRID_COLS - 1)) / GRID_COLS);
    const keyFromHeight = Math.floor((gridHeight - gap * (GRID_ROWS - 1)) / GRID_ROWS);
    const keySize = Math.max(48, Math.min(keyFromWidth, keyFromHeight));

    return (
      <Layout style={[styles.deck, landscape && styles.deckLandscape]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={[
            styles.gearButton,
            {
              top: insets.top + 8,
              right: insets.right,
              padding: 20,
              borderRadius: 24,
            },
          ]}
          onPress={() => router.navigate('/settings')}
        >
          <GearIcon size={24} color="#F5F5F7" />
        </Pressable>

        <View style={styles.stage}>
          <View style={[styles.grid, { gap }]}>
            {Array.from({ length: GRID_ROWS }, (_, row) => (
              <View key={row} style={[styles.gridRow, { gap }]}>
                {slots.slice(row * GRID_COLS, row * GRID_COLS + GRID_COLS).map((button, column) => {
                  const slot = row * GRID_COLS + column;
                  if (!button) {
                    return <GlassKey key={`empty-${slot}`} size={keySize} empty />;
                  }
                  const appearance = resolveButtonAppearance(button, macState);
                  return (
                    <GlassKey
                      key={button.id}
                      size={keySize}
                      label={appearance.label}
                      color={appearance.color}
                      icon={appearance.icon}
                      opacity={appearance.opacity}
                      onPress={() => void pressButton(button)}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        <Text style={[styles.brand, styles.brandBottom, { bottom: insets.bottom - 12 }]}>SIDEDECK</Text>
      </Layout>
    );
  }

  return (
    <View style={styles.pairRoot}>
      <PairScreen
        status={status}
        permissionDenied={permissionDenied || permission?.granted === false}
        forgetLabel={paired ? `Forget ${macName}` : undefined}
        onScan={() => void openScanner()}
        onForget={paired ? onForgetPress : undefined}
      />
      {cameraOpen ? (
        <Animated.View
          entering={SlideInDown.duration(460).easing(Easing.out(Easing.cubic))}
          exiting={SlideOutDown.duration(300).easing(Easing.in(Easing.cubic))}
          style={styles.cameraReveal}
        >
          <ScanScreen
            status={status}
            onScanned={(data) => void onScanned(data)}
            onClose={() => setCameraOpen(false)}
            forgetLabel={paired ? `Forget ${macName}` : undefined}
            onForget={paired ? onForgetPress : undefined}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

function resolveButtonAppearance(button: DeckButton, macState: MacState | null) {
  const fallbackOn = button.id === 'mute' && !button.onAppearance
    ? {
      label: 'Unmute',
      color: button.color,
      icon: { kind: 'symbol', ref: 'speaker.wave.2.fill' },
      opacity: 1,
    }
    : undefined;
  const onAppearance = button.onAppearance ?? fallbackOn;
  const activeWhen = button.activeWhen ?? (button.id === 'mute' ? 'mute' : undefined);
  const isOn =
    activeWhen === 'mute'
      ? !!macState?.mute
      : activeWhen === 'toggle'
        ? !!macState?.activeButtons?.includes(button.id)
        : false;

  if (isOn && onAppearance) {
    return {
      label: onAppearance.label ?? button.label,
      color: onAppearance.color,
      icon: onAppearance.icon,
      opacity: onAppearance.opacity ?? 1,
    };
  }

  return {
    label: button.id === 'mute' && !button.onAppearance ? 'Mute' : button.label,
    color: button.color,
    icon: button.icon,
    opacity: button.opacity ?? 1,
  };
}

function GearIcon({ size, color }: { size: number; color: string }) {
  const tooth = Math.max(3, Math.round(size * 0.22));
  const hole = Math.round(size * 0.32);
  const body = Math.round(size * 0.7);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 8 }, (_, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            width: tooth,
            height: tooth,
            borderRadius: 1,
            backgroundColor: color,
            transform: [{ rotate: `${index * 45}deg` }, { translateY: -(size * 0.38) }],
          }}
        />
      ))}
      <View
        style={{
          width: body,
          height: body,
          borderRadius: body / 2,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: hole,
            height: hole,
            borderRadius: hole / 2,
            backgroundColor: '#2C2C2E',
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pairRoot: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraReveal: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
  },
  deck: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    overflow: 'hidden',
  },
  deckLandscape: {
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  brand: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2.4,
  },
  brandBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gearButton: {
    position: 'absolute',
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2C2C2E',
    borderWidth: 1,
    borderColor: '#3A3A3C',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
