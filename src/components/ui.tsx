import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useLang, useT } from '../i18n';
import { C, F, HIT, R } from '../theme';

export const tap = (kind: 'light' | 'medium' | 'success' = 'light') => {
  if (Platform.OS === 'web') return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

export function T({ children, style, brand, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; brand?: boolean; numberOfLines?: number }) {
  const rtl = useLang((s) => s.lang) === 'ar';
  return (
    <Text
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.6}
      style={[{ color: C.black, fontSize: 15, textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' }, brand && { fontFamily: F.brand }, style]}
    >
      {children}
    </Text>
  );
}

/** Press-to-shrink button with haptics; always >= 48pt tall for accessibility. */
export const Btn = memo(function Btn({
  label,
  onPress,
  kind = 'primary',
  style,
  disabled,
  right,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'yellow' | 'ghost' | 'dark';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  right?: ReactNode;
  accessibilityLabel?: string;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const bg = { primary: C.red, yellow: C.yellow, ghost: 'transparent', dark: C.black }[kind];
  const fg = kind === 'yellow' ? C.black : kind === 'ghost' ? C.red : C.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => (s.value = withSpring(0.95))}
      onPressOut={() => (s.value = withSpring(1))}
      onPress={() => {
        tap('medium');
        onPress();
      }}
    >
      <Animated.View style={[styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, kind === 'ghost' && styles.ghost, a, style]}>
        <T brand style={{ color: fg, fontSize: 17 }}>
          {label}
        </T>
        {right}
      </Animated.View>
    </Pressable>
  );
});

export function Chip({ label, sub, active, color, onPress, disabled }: { label: string; sub?: string; active: boolean; color?: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active, disabled }}
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [styles.chip, active && styles.chipOn, (pressed || disabled) && { opacity: 0.6 }]}
    >
      {color && <View style={[styles.swatch, { backgroundColor: color }]} />}
      <View>
        <T style={[{ fontWeight: '600', fontSize: 14 }, active && { color: C.white }]}>{label}</T>
        {sub ? <T style={[{ fontSize: 11, color: C.muted }, active && { color: '#FFE3E5' }]}>{sub}</T> : null}
      </View>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ text, bg = C.yellow, fg = C.black }: { text: string; bg?: string; fg?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <T style={{ color: fg, fontSize: 11, fontWeight: '800' }}>{text}</T>
    </View>
  );
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const { t } = useT();
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('decrease', { x: label })} hitSlop={8} onPress={() => (tap(), onChange(value - 1))} style={styles.stepBtn}>
        <T style={styles.stepTxt}>−</T>
      </Pressable>
      <T style={{ minWidth: 22, textAlign: 'center', fontWeight: '700' }}>{value}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={t('increase', { x: label })} hitSlop={8} onPress={() => (tap(), onChange(value + 1))} style={styles.stepBtn}>
        <T style={styles.stepTxt}>+</T>
      </Pressable>
    </View>
  );
}

export function Progress({ value, color = C.red, track = '#F1E7D3', height = 10 }: { value: number; color?: string; track?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={{ width: `${Math.round(value * 100)}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

type IconName = 'home' | 'menu' | 'gift' | 'user' | 'bag' | 'heart' | 'heartOn' | 'back' | 'close' | 'check' | 'flame';
export function Icon({ name, color = C.black, size = 24, flip }: { name: IconName; color?: string; size?: number; flip?: boolean }) {
  const p = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {name === 'home' && <Path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" {...p} />}
      {name === 'menu' && <Path d="M4 9c0-3 3.5-5 8-5s8 2 8 5H4Zm-1 4h18M4 17h16a0 0 0 0 1 0 0c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3Z" {...p} />}
      {name === 'gift' && <Path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C10 3 6 4 7.5 7M12 7c2-4 6-3 4.5 0" {...p} />}
      {name === 'user' && (
        <>
          <Circle cx={12} cy={8} r={4} {...p} />
          <Path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" {...p} />
        </>
      )}
      {name === 'bag' && <Path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2" {...p} />}
      {(name === 'heart' || name === 'heartOn') && (
        <Path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" {...p} fill={name === 'heartOn' ? color : 'none'} />
      )}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6 6 18" {...p} />}
      {name === 'check' && <Path d="M5 12.5 10 17l9-10" {...p} />}
      {name === 'flame' && <Path d="M12 21c-4 0-6-2.7-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 1.5-2 1.5-3 2 2 2.5 4.5 2.5 7 0 3.3-2 6-6 6Z" {...p} />}
    </Svg>
  );
}

export function Stamps({ filled, total }: { filled: number; total: number }) {
  const { rtl } = useT();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }} accessibilityLabel={`${filled} of ${total} stamps`}>
      {Array.from({ length: total + 1 }, (_, i) => {
        const free = i === total;
        const on = i < filled;
        return (
          <View key={i} style={[styles.stamp, on && { backgroundColor: C.red, borderColor: C.red }, free && { borderColor: C.yellow, backgroundColor: '#FFFBD0' }]}>
            {free ? <T style={{ fontSize: 10, fontWeight: '900', textAlign: 'center' }}>{rtl ? 'مجاني' : 'FREE'}</T> : on ? <Icon name="check" color={C.white} size={18} /> : null}
          </View>
        );
      })}
    </View>
  );
}


const styles = StyleSheet.create({
  btn: { minHeight: HIT + 4, borderRadius: R.pill, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 },
  ghost: { borderWidth: 2, borderColor: C.red },
  chip: { minHeight: HIT, paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.m, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipOn: { backgroundColor: C.red, borderColor: C.red },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  card: { backgroundColor: C.card, borderRadius: R.l, padding: 16, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.cream, borderRadius: R.pill, padding: 2 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, fontWeight: '700', color: C.red },
  lang: { flexDirection: 'row', borderWidth: 1.5, borderRadius: R.pill, padding: 2, gap: 2 },
  langBtn: { minWidth: 44, minHeight: 34, paddingHorizontal: 10, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  stamp: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: C.line, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
});

/** Back that also works when the screen was opened directly (deep link / web refresh). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/menu');
}

/** Entry animations on phones only; the web preview renders final state immediately. */
export const E = <A,>(a: A): A | undefined => (Platform.OS === 'web' ? undefined : a);

/** EN | ع switch – flips the whole app instantly. */
export function LangToggle({ light }: { light?: boolean }) {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const fg = light ? C.white : C.black;
  return (
    <View style={[styles.lang, { borderColor: light ? 'rgba(255,255,255,0.6)' : C.line }]} accessibilityRole="radiogroup">
      {(['en', 'ar'] as const).map((l) => (
        <Pressable
          key={l}
          accessibilityRole="radio"
          accessibilityState={{ checked: lang === l }}
          accessibilityLabel={l === 'en' ? 'English' : 'العربية'}
          onPress={() => (tap(), setLang(l))}
          style={[styles.langBtn, lang === l && { backgroundColor: light ? C.white : C.red }]}
        >
          <Text style={{ fontFamily: F.brand, fontSize: 15, color: lang === l ? (light ? C.red : C.white) : fg }}>{l === 'en' ? 'EN' : 'عربي'}</Text>
        </Pressable>
      ))}
    </View>
  );
}
