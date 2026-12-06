// The "build it in front of you" visualiser. Every ingredient is its own animated
// layer: it drops in with a spring, the stack re-flows on the UI thread
// (Reanimated layout animations), and the guest can tilt the sandwich in 3D.
import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  LinearTransition,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type EntryExitAnimationFunction,
} from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { ING } from '../data/ingredients';
import { useT } from '../i18n';
import type { Build, MenuItem } from '../data/types';
import { Board, BreadBottom, BreadTop, Bowl, Cheese, Photo, Protein, Sauce, Veggie, breadPhoto, photoRatio, proteinPhoto, proteinStyle } from './Layers';

type Layer = { key: string; h: number; overlap: number; node: (w: number) => React.ReactNode };

const dropIn: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: -320 }, { rotate: '-7deg' }, { scaleX: 1.08 }] },
    animations: {
      opacity: withTiming(1, { duration: 90 }),
      transform: [
        { translateY: withSpring(0, { damping: 12, stiffness: 170, mass: 0.9 }) },
        { rotate: withSpring('0deg', { damping: 10 }) },
        { scaleX: withSequence(withTiming(1.08, { duration: 220 }), withSpring(1, { damping: 6 })) },
      ],
    },
  };
};

const flyOut: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 1, transform: [{ translateX: 0 }, { rotate: '0deg' }] },
    animations: {
      opacity: withTiming(0, { duration: 240 }),
      transform: [{ translateX: withTiming(220, { duration: 260 }) }, { rotate: withTiming('22deg', { duration: 260 }) }],
    },
  };
};

const reflow = LinearTransition.springify().damping(15).stiffness(180);

function makeLayers(item: MenuItem, b: Build, w: number): Layer[] {
  const L: Layer[] = [];
  const sandwich = item.kind !== 'salad';
  const bread = b.bread ? ING[b.bread] : null;
  // Real photo layer when we have one (bread, protein, lettuce), detailed drawing otherwise.
  const photo = (key: string, k: string, overlap: number, flip?: boolean): Layer => {
    const h = Math.round(w * photoRatio(k));
    return { key, h, overlap, node: (lw) => <Photo k={k} w={lw} h={h} flip={flip} /> };
  };
  if (sandwich && bread) {
    const k = breadPhoto(bread.id, false, b.toasted);
    L.push(k ? photo(`bb-${bread.id}`, k, 2) : { key: `bb-${bread.id}`, h: 40, overlap: 0, node: (lw) => <BreadBottom w={lw} h={40} color={bread.color} toasted={b.toasted} grain={bread.id} /> });
  }
  const pk = proteinPhoto(item.id);
  const p = proteinStyle(item.id);
  if (pk) {
    L.push(photo('protein', pk, 5));
    if (b.extras.includes('xprotein')) L.push(photo('protein2', pk, 9, true));
  } else if (p) {
    L.push({ key: 'protein', h: 30, overlap: 5, node: (lw) => <Protein w={lw} h={30} s={p} /> });
    if (b.extras.includes('xprotein')) L.push({ key: 'protein2', h: 24, overlap: 6, node: (lw) => <Protein w={lw} h={24} s={p} seed={3} /> });
  }
  if (b.cheese) {
    const c = ING[b.cheese].color;
    L.push({ key: `ch-${b.cheese}`, h: 18, overlap: 8, node: (lw) => <Cheese w={lw} h={18} color={c} melt={b.toasted} /> });
  }
  if (b.extras.includes('xcheese')) L.push({ key: 'ch-x', h: 14, overlap: 6, node: (lw) => <Cheese w={lw} h={14} color="#FFC94A" melt={b.toasted} /> });
  for (const v of b.veggies)
    L.push(v === 'lettuce' ? photo('v-lettuce', 'veg_lettuce', 4) : { key: `v-${v}`, h: 16, overlap: 5, node: (lw) => <Veggie w={lw} h={16} id={v} /> });
  for (const s of b.sauces) L.push({ key: `s-${s}`, h: 12, overlap: 6, node: (lw) => <Sauce w={lw} h={12} id={s} /> });
  if (sandwich && bread) {
    const k = breadPhoto(bread.id, true, b.toasted);
    L.push(k ? photo(`bt-${bread.id}`, k, 6) : { key: `bt-${bread.id}`, h: 56, overlap: 6, node: (lw) => <BreadTop w={lw} h={56} color={bread.color} toasted={b.toasted} grain={bread.id} /> });
  }
  return L;
}

const LayerView = memo(({ layer, w, z, bowl }: { layer: Layer; w: number; z: number; bowl?: number }) => {
  // in a bowl the lower layers taper with the bowl's curve so the salad looks heaped, not stacked
  const lw = bowl == null ? w : Math.round(w * Math.min(1, 0.58 + bowl * 0.09));
  return (
    <Animated.View
      entering={dropIn}
      exiting={flyOut}
      layout={reflow}
      style={[{ height: layer.h, marginBottom: -layer.overlap, zIndex: z, width: lw }, bowl != null && { borderRadius: layer.h / 2, overflow: 'hidden' }]}
    >
      {layer.node(lw)}
    </Animated.View>
  );
});

export default function SandwichStage({ item, build, width, height }: { item: MenuItem; build: Build; width: number; height: number }) {
  const { t, n } = useT();
  const salad = item.kind === 'salad';
  const w = Math.round(salad ? width * 0.8 : width * 0.88);
  const layers = useMemo(() => makeLayers(item, build, w), [item, build, w]);
  const stackH = layers.reduce((s, l) => s + l.h - l.overlap, 0);
  const room = height - 60;

  // fit-to-stage scale, springs whenever the stack grows/shrinks
  const fit = useSharedValue(1);
  useEffect(() => {
    fit.value = withSpring(Math.min(1, room / Math.max(stackH, 1)), { damping: 16 });
  }, [stackH, room, fit]);

  // drag to tilt in 3D, springs back on release
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 4,
    onUpdate: (e) => {
      'worklet';
      ry.value = Math.max(-28, Math.min(28, e.translationX / 4));
      rx.value = Math.max(-18, Math.min(18, -e.translationY / 6));
    },
    onDeactivate: () => {
      'worklet';
      rx.value = withSpring(0, { damping: 8 });
      ry.value = withSpring(0, { damping: 8 });
    },
  });

  // gentle idle float so the stage feels alive
  const float = useSharedValue(0);
  useEffect(() => {
    float.value = withRepeat(withTiming(1, { duration: 1800 }), -1, true);
  }, [float]);

  const stackStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { translateY: interpolate(float.value, [0, 1], [0, -5]) },
      { rotateX: `${rx.value}deg` },
      { rotateY: `${ry.value}deg` },
      { scale: fit.value },
    ],
  }));
  const boardStyle = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(fit.value, [0.4, 1], [0.7, 1], 'clamp') }] }));
  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: interpolate(float.value, [0, 1], [1, 0.92]) * fit.value }, { translateX: ry.value * 1.2 }],
    opacity: interpolate(float.value, [0, 1], [0.28, 0.2]),
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.stage, { height }]} accessible accessibilityRole="image" accessibilityLabel={t('preview', { name: n(item) })}>
        <Animated.View pointerEvents="none" style={[styles.board, { transformOrigin: 'bottom' }, boardStyle]}>
          <Board w={Math.min(width - 8, w + 40)} h={30} />
        </Animated.View>
        <Animated.View style={[styles.shadow, { width: w }, shadowStyle]} />
        <Animated.View style={[styles.stack, { transformOrigin: 'bottom' }, stackStyle]}>
          {[...layers].reverse().map((l, i) => (
            <LayerView key={l.key} layer={l} w={w} z={layers.length - i} bowl={salad ? layers.length - 1 - i : undefined} />
          ))}
          {salad && <View style={{ height: 18 }} />}
        </Animated.View>
        {salad && (
          <Animated.View pointerEvents="none" style={[styles.bowl, stackStyle]}>
            <Bowl w={width * 0.86} h={120} />
          </Animated.View>
        )}
        {build.toasted && !salad && <Steam />}
      </View>
    </GestureDetector>
  );
}

/** Rising heat lines when "toasted" is on. */
function Steam() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1400 }), -1, false);
  }, [t]);
  const st = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 0.3, 1], [0, 0.7, 0]), transform: [{ translateY: -t.value * 26 }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.steam, st]}>
      <Svg width={120} height={40}>
        {[20, 60, 100].map((x) => (
          <Path key={x} d={`M${x} 38 q-8 -9 0 -18 q8 -9 0 -18`} stroke="#F6A623" strokeWidth={3} fill="none" strokeLinecap="round" />
        ))}
        <Ellipse cx={60} cy={39} rx={1} ry={1} fill="transparent" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { width: '100%', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 22, overflow: 'hidden' },
  stack: { alignItems: 'center', justifyContent: 'flex-end' },
  board: { position: 'absolute', bottom: 2, alignItems: 'center' },
  shadow: { position: 'absolute', bottom: 18, height: 12, borderRadius: 999, backgroundColor: '#000' },
  bowl: { position: 'absolute', bottom: 20, zIndex: 50 },
  steam: { position: 'absolute', top: 6 },
});

LayerView.displayName = 'LayerView';
