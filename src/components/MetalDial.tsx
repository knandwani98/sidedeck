import { GestureResponderEvent, StyleSheet, Text, View } from 'react-native';

const SIZE = 92;
const FACE = 72;
const TICKS = 48;
const START_ANGLE = -135;
const SWEEP = 270;

type MetalDialProps = {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onChangeEnd: (value: number) => void;
};

export function MetalDial({
  label,
  value,
  disabled = false,
  onChange,
  onChangeEnd,
}: MetalDialProps) {
  function handleMove(event: GestureResponderEvent) {
    if (disabled) return;
    onChange(valueFromPoint(event.nativeEvent.locationX, event.nativeEvent.locationY));
  }

  function handleEnd(event: GestureResponderEvent) {
    if (disabled) return;
    onChangeEnd(valueFromPoint(event.nativeEvent.locationX, event.nativeEvent.locationY));
  }

  const angle = START_ANGLE + clamp(value) * SWEEP;

  return (
    <View style={styles.wrap}>
      <View
        collapsable={false}
        style={[styles.dial, disabled && styles.disabled]}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={handleMove}
        onResponderMove={handleMove}
        onResponderRelease={handleEnd}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(clamp(value) * 100) }}
      >
        <View pointerEvents="none" style={styles.knurl}>
          {Array.from({ length: TICKS }, (_, index) => (
            <View
              key={index}
              style={[
                styles.tick,
                {
                  transform: [
                    { rotate: `${(index / TICKS) * 360}deg` },
                    { translateY: -SIZE / 2 + 6 },
                  ],
                },
              ]}
            />
          ))}
        </View>
        <View pointerEvents="none" style={styles.face}>
          <View style={[styles.blade, styles.bladeLight]} />
          <View style={[styles.blade, styles.bladeDark]} />
          <View style={[styles.blade, styles.bladeMid]} />
          <View style={[styles.blade, styles.bladeSoft]} />
          <View style={styles.ring} />
          <View style={[styles.rotor, { transform: [{ rotate: `${angle}deg` }] }]}>
            <View style={styles.needle} />
          </View>
          <View style={styles.hub} />
        </View>
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.percent}>{Math.round(clamp(value) * 100)}%</Text>
    </View>
  );
}

function valueFromPoint(x: number, y: number) {
  const dx = x - SIZE / 2;
  const dy = y - SIZE / 2;
  let degrees = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  if (degrees > 180) degrees -= 360;
  const clamped = Math.min(SWEEP / 2, Math.max(-SWEEP / 2, degrees));
  return clamp((clamped - START_ANGLE) / SWEEP);
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4, minWidth: 108 },
  dial: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#141416',
  },
  disabled: { opacity: 0.4 },
  knurl: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    position: 'absolute',
    width: 2,
    height: 8,
    borderRadius: 1,
    backgroundColor: '#7A7A7E',
  },
  face: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3A3A3E',
    borderWidth: 1.5,
    borderColor: '#B0B0B4',
  },
  blade: {
    position: 'absolute',
    width: FACE,
    height: FACE,
  },
  bladeLight: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    transform: [{ rotate: '24deg' }, { translateX: -FACE / 3 }],
  },
  bladeDark: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    transform: [{ rotate: '24deg' }, { translateX: FACE / 3 }],
  },
  bladeMid: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    transform: [{ rotate: '118deg' }, { translateX: -FACE / 4 }],
  },
  bladeSoft: {
    backgroundColor: 'rgba(0,0,0,0.16)',
    transform: [{ rotate: '118deg' }, { translateX: FACE / 4 }],
  },
  ring: {
    position: 'absolute',
    width: FACE - 16,
    height: FACE - 16,
    borderRadius: (FACE - 16) / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  rotor: {
    position: 'absolute',
    width: FACE,
    height: FACE,
    alignItems: 'center',
  },
  needle: {
    marginTop: 8,
    width: 4,
    height: 24,
    borderRadius: 2,
    backgroundColor: '#F5F5F7',
  },
  hub: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#1C1C1E',
    borderWidth: 1.5,
    borderColor: '#D0D0D4',
  },
  label: {
    color: '#C7C7CC',
    fontSize: 13,
    fontWeight: '600',
  },
  percent: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '700',
  },
});
