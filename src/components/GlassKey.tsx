import { SymbolView } from 'expo-symbols';
import { Image, PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';

import type { DeckIcon } from '../../modules/side-deck-link/src/SideDeckLink.types';

type GlassKeyProps = {
  size: number;
  label?: string;
  color?: string;
  icon?: DeckIcon;
  opacity?: number;
  empty?: boolean;
  onPress?: () => void;
};

export function GlassKey({
  size,
  label,
  color = '#3A3A3C',
  icon,
  opacity = 1,
  empty = false,
  onPress,
}: GlassKeyProps) {
  const radius = Math.max(14, Math.round(size * 0.22));
  const inset = Math.max(4, Math.round(size * 0.07));
  const symbolSize = Math.max(22, Math.round(size * 0.42));

  return (
    <Pressable
      disabled={empty}
      onPress={onPress}
      style={({ pressed }) => [
        styles.shell,
        {
          width: size,
          height: size,
          borderRadius: radius,
          transform: [{ translateY: pressed && !empty ? 1 : 0 }, { scale: pressed && !empty ? 0.98 : 1 }],
        },
      ]}
    >
      {!empty ? (
        <View
          style={[
            styles.icon,
            {
              borderRadius: radius,
              backgroundColor: color,
              opacity,
            },
          ]}
        />
      ) : null}
      <View style={[styles.bezel, { borderRadius: radius }]} />
      {!empty ? (
        <View pointerEvents="none" style={[styles.artwork, { opacity, borderRadius: radius }]}>
          <KeyArtwork icon={icon} size={size} symbolSize={symbolSize} radius={radius} />
        </View>
      ) : null}
      <View
        style={[
          styles.face,
          {
            top: inset,
            right: inset,
            bottom: inset + 1,
            left: inset,
            borderRadius: radius - 4,
            backgroundColor: empty ? '#101012' : 'transparent',
          },
        ]}
      >
        {!empty ? (
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.label, { fontSize: size < 64 ? 10 : 11 }]}
          >
            {label}
          </Text>
        ) : null}
      </View>
      <View pointerEvents="none" style={[styles.glass, { borderRadius: radius }]}>
        <View style={[styles.topRim, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]} />
        <View style={styles.topHighlight} />
        <View style={styles.sheen} />
        <View style={styles.leftGlint} />
        <View style={styles.rightGlint} />
        <View style={[styles.bottomDepth, { borderBottomLeftRadius: radius - 1, borderBottomRightRadius: radius - 1 }]} />
        <View style={[styles.glassEdge, { borderRadius: radius }]} />
      </View>
    </Pressable>
  );
}

function KeyArtwork({
  icon,
  size,
  symbolSize,
  radius,
}: {
  icon?: DeckIcon;
  size: number;
  symbolSize: number;
  radius: number;
}) {
  if (!icon?.ref) return null;

  if (icon.kind === 'image' || icon.kind === 'avatar') {
    const pixelSize = PixelRatio.roundToNearestPixel(size);
    return (
      <Image
        source={{ uri: imageUri(icon.ref) }}
        style={{ width: pixelSize, height: pixelSize, borderRadius: radius }}
        resizeMode="cover"
      />
    );
  }

  return (
    <View pointerEvents="none" style={styles.symbolWrap}>
      <SymbolView
        name={icon.ref}
        size={symbolSize}
        tintColor="#F5F5F7"
        style={{ width: symbolSize, height: symbolSize }}
      />
    </View>
  );
}

function imageUri(ref: string) {
  if (ref.startsWith('data:') || ref.startsWith('file:') || ref.startsWith('http')) {
    return ref;
  }
  return `data:image/png;base64,${ref}`;
}

const styles = StyleSheet.create({
  shell: {
    backgroundColor: '#050506',
    shadowColor: '#000',
    shadowOpacity: 0.7,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  bezel: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.42)',
    borderLeftColor: 'rgba(255,255,255,0.18)',
    borderRightColor: 'rgba(180,210,255,0.16)',
    borderBottomColor: 'rgba(0,0,0,0.85)',
  },
  face: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 4,
    paddingBottom: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    borderLeftColor: 'rgba(255,255,255,0.04)',
    borderRightColor: 'rgba(0,0,0,0.35)',
    borderBottomColor: 'rgba(0,0,0,0.55)',
  },
  icon: {
    ...StyleSheet.absoluteFill,
  },
  artwork: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  symbolWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
  },
  label: {
    width: '100%',
    color: '#F5F5F7',
    fontWeight: '600',
    textAlign: 'center',
  },
  glass: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  topHighlight: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  sheen: {
    position: 'absolute',
    top: -6,
    left: -12,
    width: '78%',
    height: '48%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    transform: [{ rotate: '-20deg' }],
  },
  leftGlint: {
    position: 'absolute',
    top: 10,
    bottom: 12,
    left: 2,
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  rightGlint: {
    position: 'absolute',
    top: 12,
    bottom: 10,
    right: 2,
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(140,190,255,0.28)',
  },
  bottomDepth: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '26%',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  glassEdge: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
});
