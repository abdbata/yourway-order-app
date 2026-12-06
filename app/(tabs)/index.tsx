import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Btn, Card, E, LangToggle, Progress, Stamps, T } from '../../src/components/ui';
import { STAMPS_FOR_FREE, tierFor } from '../../src/data/loyalty';
import { MENU } from '../../src/data/menu';
import { STATUS_KEY, useT } from '../../src/i18n';
import { ITEM, useStore } from '../../src/store';
import { C, R } from '../../src/theme';

const logo = require('../../assets/images/logo.png');

export default function Home() {
  const top = useSafeAreaInsets().top;
  const { t, n, jd, rtl } = useT();
  const profile = useStore((s) => s.profile);
  const points = useStore((s) => s.points);
  const lifetime = useStore((s) => s.lifetime);
  const stamps = useStore((s) => s.stamps);
  const freeSubs = useStore((s) => s.freeSubs);
  const orders = useStore((s) => s.orders);
  const addToCart = useStore((s) => s.addToCart);
  const { tier, next, progress } = tierFor(lifetime);
  const protein = useMemo(() => [...MENU].filter((m) => m.kind !== 'toastie').sort((a, b) => b.protein - a.protein).slice(0, 6), []);
  const live = orders.find((o) => o.status !== 'collected');
  const last = orders[0];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 120 }}>
      <View style={[styles.hero, { paddingTop: top + 12 }]}>
        <View style={styles.heroTop}>
          <Image source={logo} style={{ width: 150, height: 53 }} contentFit="contain" accessibilityLabel="Your Way" />
          <LangToggle light />
        </View>
        <T brand style={styles.hello}>
          {profile ? t('hi', { name: profile.name.split(' ')[0] }) : t('tagline')}
        </T>
        <T style={{ color: '#FFE3E5' }}>Fast Food butttt Healthy</T>
      </View>

      <Animated.View entering={E(FadeInDown.delay(60))} style={{ paddingHorizontal: 16, marginTop: -34 }}>
        <Pressable onPress={() => router.push('/rewards')} accessibilityRole="button" accessibilityLabel={`${t('yourPoints')}: ${points}`}>
          <Card>
            <View style={styles.row}>
              <View>
                <T style={{ color: C.muted }}>{t('yourPoints')}</T>
                <T brand style={{ fontSize: 34, color: C.red, lineHeight: 42 }}>
                  {points.toLocaleString('en')}
                </T>
              </View>
              <Badge text={`${rtl ? tier.ar : tier.en.toUpperCase()} · x${tier.multiplier}`} bg={tier.id === 'gold' ? C.gold : tier.id === 'silver' ? C.silver : C.bronze} fg={C.white} />
            </View>
            <Progress value={progress} />
            <T style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>
              {next ? t('ptsTo', { n: (next.min - lifetime).toLocaleString('en'), tier: n(next) }) : t('topTier')}
            </T>
            <View style={{ height: 14 }} />
            <T style={{ fontWeight: '700', marginBottom: 8 }}>{t('stampTitle', { n: STAMPS_FOR_FREE })}</T>
            <Stamps filled={stamps} total={STAMPS_FOR_FREE} />
            {freeSubs > 0 && <T style={{ color: C.green, marginTop: 8, fontWeight: '700' }}>{t('freeSubs', { n: freeSubs })}</T>}
          </Card>
        </Pressable>
      </Animated.View>

      {live && (
        <Animated.View entering={E(FadeInDown)} style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <Pressable onPress={() => router.push({ pathname: '/order/[id]', params: { id: live.id } })}>
            <Card style={{ backgroundColor: C.black }}>
              <T style={{ color: C.yellow, fontWeight: '800' }}>
                {t('order')} {live.id}
              </T>
              <T brand style={{ color: C.white, fontSize: 20 }}>
                {t(STATUS_KEY[live.status])}
              </T>
            </Card>
          </Pressable>
        </Animated.View>
      )}

      <Animated.View entering={E(FadeInDown.delay(120))} style={styles.cta}>
        <View style={{ flex: 1 }}>
          <T brand style={{ fontSize: 22, color: C.black }}>
            {t('buildOwn')}
          </T>
          <T style={{ color: C.black, opacity: 0.7 }}>{t('buildOwnSub')}</T>
        </View>
        <Btn label={t('start')} kind="primary" onPress={() => router.push({ pathname: '/build/[id]', params: { id: 'sw-roasted-chicken' } })} />
      </Animated.View>

      {last && (
        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <Card style={styles.row}>
            <View style={{ flex: 1 }}>
              <T style={{ color: C.muted, fontSize: 12 }}>{t('orderAgain')}</T>
              <T style={{ fontWeight: '700' }} numberOfLines={1}>
                {last.lines.map((l) => (ITEM[l.itemId] ? n(ITEM[l.itemId]) : l.note)).join(rtl ? '، ' : ', ')}
              </T>
            </View>
            <Btn
              label={t('reorder')}
              kind="ghost"
              onPress={() => {
                last.lines.filter((l) => !l.rewardId && ITEM[l.itemId]).forEach((l) => addToCart(l.itemId, l.build, l.qty));
                router.push('/cart');
              }}
            />
          </Card>
        </View>
      )}

      <T brand style={styles.h2}>
        {t('proteinPicks')}
      </T>
      {/* Horizontal lists: keep the scroller LTR and invert it in Arabic so it starts at the right edge on every platform. */}
      <FlatList
        horizontal
        inverted={rtl}
        style={{ direction: 'ltr' }}
        data={protein}
        keyExtractor={(m) => m.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/build/[id]', params: { id: item.id } })}
            style={[styles.pick, { direction: rtl ? 'rtl' : 'ltr' }]}
            accessibilityRole="button"
            accessibilityLabel={`${n(item)}, ${t('proteinG', { n: item.protein })}, ${jd(item.price)}`}
          >
            <Image source={item.image} style={{ width: 150, height: 110 }} contentFit="contain" transition={150} recyclingKey={item.id} />
            <T style={{ fontWeight: '700' }} numberOfLines={1}>
              {n(item)}
            </T>
            <T style={{ color: C.muted, fontSize: 12 }}>{item.kind === 'salad' ? t('salad') : t('sandwich9')}</T>
            <View style={[styles.row, { marginTop: 4 }]}>
              <Badge text={t('proteinG', { n: item.protein })} />
              <T style={{ fontWeight: '800', color: C.red }}>{jd(item.price)}</T>
            </View>
          </Pressable>
        )}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: C.red, paddingHorizontal: 20, paddingBottom: 50, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hello: { color: C.white, fontSize: 28, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 },
  cta: { marginHorizontal: 16, marginTop: 14, backgroundColor: C.yellow, borderRadius: R.l, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  h2: { fontSize: 22, marginTop: 22, marginBottom: 8, marginHorizontal: 16 },
  pick: { width: 178, backgroundColor: C.white, borderRadius: R.l, padding: 12, gap: 2 },
});
