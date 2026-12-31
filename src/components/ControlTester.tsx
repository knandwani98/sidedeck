import { useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';

type ControlKind = 'volume' | 'brightness';

type ControlTesterProps = {
  kind: ControlKind;
  value: number;
  disabled?: boolean;
  onKindChange: (kind: ControlKind) => void;
  onChange: (value: number) => void;
  onChangeEnd: (value: number) => void;
};

const THUMB = 24;

export function ControlTester({
  kind,
  value,
  disabled = false,
  onKindChange,
  onChange,
  onChangeEnd,
}: ControlTesterProps) {
  const [trackWidth, setTrackWidth] = useState(1);
  const clamped = clamp(value);
  const travel = Math.max(0, trackWidth - THUMB);
  const thumbLeft = clamped * travel;
  const fillWidth = thumbLeft + THUMB / 2;
  const label = kind === 'volume' ? 'Sound' : 'Display';

  function valueFromEvent(event: GestureResponderEvent) {
    return clamp((event.nativeEvent.locationX - THUMB / 2) / Math.max(1, travel));
  }

  function onLayout(event: LayoutChangeEvent) {
    setTrackWidth(Math.max(1, event.nativeEvent.layout.width));
  }

  return (
    <View style={[styles.card, disabled && styles.disabled]}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.modes}>
          <Pressable
            style={[styles.mode, kind === 'brightness' && styles.modeActive]}
            onPress={() => onKindChange('brightness')}
          >
            <Text style={[styles.modeText, kind === 'brightness' && styles.modeTextActive]}>Display</Text>
          </Pressable>
          <Pressable
            style={[styles.mode, kind === 'volume' && styles.modeActive]}
            onPress={() => onKindChange('volume')}
          >
            <Text style={[styles.modeText, kind === 'volume' && styles.modeTextActive]}>Sound</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.sliderRow}>
        {kind === 'brightness' ? <SunIcon size={15} /> : <HeadphonesIcon size={16} />}
        <View
          style={styles.trackHit}
          onLayout={onLayout}
          onStartShouldSetResponder={() => !disabled}
          onMoveShouldSetResponder={() => !disabled}
          onResponderGrant={(event) => onChange(valueFromEvent(event))}
          onResponderMove={(event) => onChange(valueFromEvent(event))}
          onResponderRelease={(event) => onChangeEnd(valueFromEvent(event))}
        >
          <View pointerEvents="none" style={styles.track}>
            <View style={[styles.fill, { width: fillWidth }]} />
          </View>
          <View pointerEvents="none" style={[styles.thumb, { left: thumbLeft }]} />
        </View>
        {kind === 'brightness' ? <SunIcon size={22} /> : <SpeakerIcon size={20} />}
      </View>
    </View>
  );
}

function SunIcon({ size }: { size: number }) {
  const core = size * 0.5;
  const rayHeight = size * 0.14;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 8 }, (_, index) => (
        <View
          key={index}
          style={[
            styles.ray,
            {
              height: rayHeight,
              transform: [{ rotate: `${index * 45}deg` }, { translateY: -(size * 0.4) }],
            },
          ]}
        />
      ))}
      <View
        style={{
          width: core,
          height: core,
          borderRadius: core / 2,
          backgroundColor: '#F5F5F7',
        }}
      />
    </View>
  );
}

function HeadphonesIcon({ size }: { size: number }) {
  const band = size * 0.82;
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          marginTop: 1,
          width: band,
          height: band * 0.72,
          borderTopLeftRadius: band / 2,
          borderTopRightRadius: band / 2,
          borderWidth: 1.7,
          borderBottomWidth: 0,
          borderColor: '#F5F5F7',
        }}
      />
      <View style={styles.earRow}>
        <View style={styles.ear} />
        <View style={styles.ear} />
      </View>
    </View>
  );
}

function SpeakerIcon({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <View style={styles.speakerBody} />
      <View style={styles.speakerCone} />
      <View style={styles.speakerWave} />
    </View>
  );
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: 'rgba(72, 72, 78, 0.72)',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    color: '#F5F5F7',
    fontSize: 17,
    fontWeight: '700',
  },
  modes: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 12,
    padding: 2,
  },
  mode: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  modeActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  modeText: {
    color: '#AEAEB2',
    fontSize: 12,
    fontWeight: '600',
  },
  modeTextActive: {
    color: '#F5F5F7',
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trackHit: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#F5F5F7',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
  },
  ray: {
    position: 'absolute',
    width: 1.5,
    borderRadius: 1,
    backgroundColor: '#F5F5F7',
  },
  earRow: {
    position: 'absolute',
    bottom: 1,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ear: {
    width: 4.5,
    height: 7,
    borderRadius: 2,
    backgroundColor: '#F5F5F7',
  },
  speakerBody: {
    width: 4,
    height: 7,
    backgroundColor: '#F5F5F7',
    borderRadius: 1,
  },
  speakerCone: {
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftWidth: 7,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#F5F5F7',
    marginLeft: -1,
  },
  speakerWave: {
    width: 6,
    height: 10,
    marginLeft: 2,
    borderRightWidth: 1.6,
    borderColor: '#F5F5F7',
    borderRadius: 6,
  },
  disabled: { opacity: 0.4 },
});
