import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeOutLeft, FadeOutRight, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Btn, Card, Icon, Stepper, T, goBack, tap } from '../src/components/ui';
import { describeBuild } from '../src/data/ingredients';
import { REWARDS, pointsFor } from '../src/data/loyalty';
import { useT } from '../src/i18n';
import type { Order } from '../src/data/types';
import { ITEM, cartTotal, useStore } from '../src/store';
import { C, R } from '../src/theme';

export default function Cart() {
  const insets = useSafeAreaInsets();
  const { t, n, jd, lang, rtl } = useT();
  const cart = useStore((s) => s.cart);
  const setQty = useStore((s) => s.setQty);
  const lifetime = useStore((s) => s.lifetime);
  const profile = useStore((s) => s.profile);
  const freeSubs = useStore((s) => s.freeSubs);
  const claimFreeSub = useStore((s) => s.claimFreeSub);
  const placeOrder = useStore((s) => s.placeOrder);
  const [pickup, setPickup] = useState<Order['pickup']>('pickup');
  const total = cartTotal(cart);
  const earn = pointsFor(total, lifetime);

  const checkout = () => {
    const o = placeOrder(pickup);
    if (o) {
      tap('success');
      router.replace({ pathname: '/order/[id]', params: { id: o.id } });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cream, paddingTop: insets.top || 12 }}>
      <View style={styles.head}>
        <T brand style={{ fontSize: 28 }}>
          {t('basket')}
        </T>
        <Pressable onPress={() => goBack()} style={styles.close} accessibilityRole="button" accessibilityLabel={t('closeBasket')}>
          <Icon name="close" />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 200 }}>
        {!cart.length && <T style={{ textAlign: 'center', color: C.muted, marginTop: 60 }}>{t('basketEmpty')}</T>}
        {cart.map((l) => {
          const it = ITEM[l.itemId];
          return (
            <Animated.View key={l.key} exiting={rtl ? FadeOutRight : FadeOutLeft} layout={LinearTransition}>
              <Card style={styles.line}>
                {it ? <Image source={it.image} style={{ width: 70, height: 56 }} contentFit="contain" /> : <T style={{ fontSize: 36 }}>🎁</T>}
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '800' }}>{it ? n(it) : (() => { const r = REWARDS.find((x) => x.id === l.rewardId); return r ? n(r) : l.note; })()}</T>
                  {l.build && (
                    <T style={{ color: C.muted, fontSize: 12 }} numberOfLines={3}>
                      {describeBuild(l.build, lang)}
                    </T>
                  )}
                  {l.rewardId ? <Badge text={l.rewardId === 'stamp' ? t('stampFree') : t('rewardFree')} bg={C.green} fg={C.white} /> : <T style={{ color: C.red, fontWeight: '800' }}>{jd(l.unitPrice * l.qty)}</T>}
                </View>
                {l.rewardId ? (
                  <Pressable onPress={() => setQty(l.key, 0)} accessibilityRole="button" accessibilityLabel={t('removeReward')} hitSlop={10}>
                    <Icon name="close" color={C.muted} />
                  </Pressable>
                ) : (
                  <Stepper value={l.qty} onChange={(q) => setQty(l.key, q)} label={it ? n(it) : t('item')} />
                )}
              </Card>
            </Animated.View>
          );
        })}

        {freeSubs > 0 && (
          <Card style={{ backgroundColor: '#FFFBD0' }}>
            <T style={{ fontWeight: '800' }}>{t('stampDone', { n: freeSubs })}</T>
            <Btn label={t('addFreeSub')} kind="ghost" style={{ marginTop: 8 }} onPress={() => claimFreeSub('sw-roasted-chicken')} />
          </Card>
        )}

        {cart.length > 0 && (
          <>
            <T brand style={{ fontSize: 18, marginTop: 8 }}>
              {t('howWant')}
            </T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['pickup', 'dine-in'] as const).map((p) => (
                <Pressable key={p} onPress={() => (tap(), setPickup(p))} accessibilityRole="radio" accessibilityState={{ checked: pickup === p }} style={[styles.opt, pickup === p && styles.optOn]}>
                  <T style={[{ fontWeight: '800' }, pickup === p && { color: C.white }]}>{p === 'pickup' ? t('pickup') : t('dineIn')}</T>
                </Pressable>
              ))}
            </View>
            <Card>
              <Row k={t('subtotal')} v={jd(total)} />
              <Row k={t('payCounter')} v={t('cashCard')} />
              <Row k={profile ? t('willEarn') : t('signToEarn')} v={`+${earn} ${t('pts')}`} green />
            </Card>
          </>
        )}
      </ScrollView>

      {cart.length > 0 && (
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
          <Btn label={t('placeOrder', { p: jd(total) })} onPress={checkout} style={{ flex: 1 }} />
        </View>
      )}
    </View>
  );
}

function Row({ k, v, green }: { k: string; v: string; green?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <T style={{ color: C.muted }}>{k}</T>
      <T style={{ fontWeight: '800', color: green ? C.green : C.black }}>{v}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  opt: { flex: 1, minHeight: 52, borderRadius: R.m, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  optOn: { backgroundColor: C.red },
  bar: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 16 },
});
