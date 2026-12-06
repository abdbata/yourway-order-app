import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SandwichStage from '../../src/components/SandwichStage';
import { E, Btn, Chip, Icon, T, goBack, tap } from '../../src/components/ui';
import { MAX_SAUCES, byGroup, defaultBuild, nutrition, unitPrice } from '../../src/data/ingredients';
import type { Build, Ingredient } from '../../src/data/types';
import { useT } from '../../src/i18n';
import { ITEM, useStore } from '../../src/store';
import { C, F, R } from '../../src/theme';

type Step = 'bread' | 'cheese' | 'veggies' | 'sauces' | 'extras';

export default function Builder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = ITEM[id ?? ''] ?? ITEM['sw-roasted-chicken'];
  const insets = useSafeAreaInsets();
  const { t, n: nm, jd, rtl, fwd } = useT();
  const other = (g: Ingredient) => (rtl ? g.en : g.ar);
  const { width, height } = useWindowDimensions();
  const addToCart = useStore((s) => s.addToCart);
  const freeSubs = useStore((s) => s.freeSubs);
  const [b, setB] = useState<Build>(() => defaultBuild(item));
  const salad = item.kind === 'salad';
  const steps: Step[] = salad ? ['cheese', 'veggies', 'sauces', 'extras'] : ['bread', 'cheese', 'veggies', 'sauces', 'extras'];
  const [step, setStep] = useState<Step>(steps[0]);
  const price = unitPrice(item, b);
  const n = nutrition(item, b);
  const stageW = Math.min(width, 520) - 32;

  const toggle = (key: 'veggies' | 'sauces' | 'extras', v: string) =>
    setB((x) => {
      const has = x[key].includes(v);
      if (!has && key === 'sauces' && x.sauces.length >= MAX_SAUCES) return x;
      return { ...x, [key]: has ? x[key].filter((y) => y !== v) : [...x[key], v] };
    });

  const add = () => {
    tap('success');
    addToCart(item.id, b);
    goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <View style={[styles.stageWrap, { paddingTop: insets.top }]}>
        <View style={styles.topbar}>
          <Pressable onPress={() => goBack()} style={styles.round} accessibilityRole="button" accessibilityLabel={t('closeBuilder')}>
            <Icon name="close" />
          </Pressable>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <T brand style={{ fontSize: 22, textAlign: 'center' }} numberOfLines={1}>
              {nm(item)}
            </T>
            <T style={{ color: C.muted, fontSize: 12, textAlign: 'center' }}>{salad ? t('saladBowl') : t('subDrag')}</T>
          </View>
          <View style={styles.round} />
        </View>
        <SandwichStage item={item} build={b} width={stageW} height={Math.min(300, height * 0.36)} />
        <View style={styles.stats}>
          <Stat label={t('kcal')} value={n.kcal} />
          <Stat label={t('protein')} value={rtl ? `${n.protein} غ` : `${n.protein}g`} />
          <Stat label={t('price')} value={jd(price)} red />
        </View>
      </View>

      <View style={styles.steps} accessibilityRole="tablist">
        {steps.map((s, i) => (
          <Pressable key={s} accessibilityRole="tab" accessibilityState={{ selected: s === step }} onPress={() => (tap(), setStep(s))} style={[styles.step, s === step && styles.stepOn]}>
            <T style={[{ fontFamily: F.brand, fontSize: 14 }, s === step && { color: C.white }]}>
              {i + 1}. {t(s)}
            </T>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 180 }}>
        <Animated.View key={step} entering={E((rtl ? FadeInLeft : FadeInRight).duration(180))} style={styles.grid}>
          {step === 'bread' && (
            <>
              {byGroup('bread').map((g) => (
                <Chip key={g.id} label={nm(g)} sub={other(g)} color={g.color} active={b.bread === g.id} onPress={() => setB((x) => ({ ...x, bread: g.id }))} />
              ))}
              <View style={styles.toggleRow}>
                <T style={{ fontWeight: '700', flex: 1 }}>{t('toasted')}</T>
                <Switch value={b.toasted} onValueChange={(v) => (tap(), setB((x) => ({ ...x, toasted: v })))} trackColor={{ true: C.red, false: C.line }} accessibilityLabel={t('toasted')} />
              </View>
            </>
          )}
          {step === 'cheese' && (
            <>
              <Chip label={t('noCheese')} active={!b.cheese} onPress={() => setB((x) => ({ ...x, cheese: null }))} />
              {byGroup('cheese').map((g) => (
                <Chip key={g.id} label={nm(g)} sub={other(g)} color={g.color} active={b.cheese === g.id} onPress={() => setB((x) => ({ ...x, cheese: g.id }))} />
              ))}
            </>
          )}
          {step === 'veggies' &&
            byGroup('veggie').map((g) => <Chip key={g.id} label={nm(g)} sub={other(g)} color={g.color} active={b.veggies.includes(g.id)} onPress={() => toggle('veggies', g.id)} />)}
          {step === 'sauces' && (
            <>
              <T style={{ width: '100%', color: C.muted }}>{t('pickUpTo', { max: MAX_SAUCES, n: b.sauces.length })}</T>
              {byGroup('sauce').map((g) => (
                <Chip
                  key={g.id}
                  label={nm(g)}
                  sub={other(g)}
                  color={g.color}
                  active={b.sauces.includes(g.id)}
                  disabled={!b.sauces.includes(g.id) && b.sauces.length >= MAX_SAUCES}
                  onPress={() => toggle('sauces', g.id)}
                />
              ))}
            </>
          )}
          {step === 'extras' && (
            <>
              {byGroup('extra').map((g) => (
                <Chip key={g.id} label={`${nm(g)} +${jd(g.price)}`} sub={other(g)} color={g.color} active={b.extras.includes(g.id)} onPress={() => toggle('extras', g.id)} />
              ))}
              {item.combo != null && (
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '700' }}>{t('combo')}</T>
                    <T style={{ color: C.muted, fontSize: 12 }}>
                      {t('comboSub', { p: jd(item.combo - item.price) })}
                    </T>
                  </View>
                  <Switch value={b.combo} onValueChange={(v) => (tap(), setB((x) => ({ ...x, combo: v })))} trackColor={{ true: C.red, false: C.line }} accessibilityLabel={t('combo')} />
                </View>
              )}
            </>
          )}
        </Animated.View>
      </ScrollView>

      <Animated.View entering={E(FadeIn)} style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        {step !== steps[steps.length - 1] ? (
          <Btn label={`${t('next')} ${fwd}`} kind="dark" style={{ flex: 1 }} onPress={() => setStep(steps[steps.indexOf(step) + 1])} />
        ) : null}
        <Btn label={t('add', { p: jd(price) })} onPress={add} style={{ minWidth: 150 }} />
      </Animated.View>
      {freeSubs > 0 && !salad && (
        <View style={[styles.free, { bottom: insets.bottom + 84 }]}>
          <T style={{ color: C.black, fontSize: 12, fontWeight: '700' }}>{t('freeHint')}</T>
        </View>
      )}
    </View>
  );
}

function Stat({ label, value, red }: { label: string; value: string | number; red?: boolean }) {
  return (
    <View style={{ alignItems: 'center', minWidth: 80 }}>
      <T brand style={{ fontSize: 20, color: red ? C.red : C.black }}>
        {value}
      </T>
      <T style={{ fontSize: 11, color: C.muted }}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  stageWrap: { backgroundColor: '#FFF1C9', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingBottom: 10, alignItems: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, width: '100%' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', paddingHorizontal: 16 },
  steps: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingTop: 12, flexWrap: 'wrap' },
  step: { paddingHorizontal: 12, minHeight: 38, justifyContent: 'center', borderRadius: R.pill, backgroundColor: C.white },
  stepOn: { backgroundColor: C.red },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggleRow: { width: '100%', flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderRadius: R.m, padding: 14, marginTop: 6, minHeight: 56 },
  bar: { position: 'absolute', start: 0, end: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 16, elevation: 12 },
  free: { position: 'absolute', alignSelf: 'center', backgroundColor: C.yellow, paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill },
});
