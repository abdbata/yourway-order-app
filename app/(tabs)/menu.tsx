import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, E, Icon, T, tap } from '../../src/components/ui';
import { MENU } from '../../src/data/menu';
import type { Kind, MenuItem } from '../../src/data/types';
import { useT, type Key } from '../../src/i18n';
import { useStore } from '../../src/store';
import { C, F, R } from '../../src/theme';

const TABS: { k: Kind | 'fav'; label: Key }[] = [
  { k: 'sandwich', label: 'sandwiches' },
  { k: 'salad', label: 'salads' },
  { k: 'toastie', label: 'toasties' },
  { k: 'fav', label: 'saved' },
];

export default function Menu() {
  const top = useSafeAreaInsets().top;
  const { t } = useT();
  const [tab, setTab] = useState<Kind | 'fav'>('sandwich');
  const favourites = useStore((s) => s.favourites);
  // Rows of two cards: each row is a flex row, so it mirrors automatically in Arabic.
  const rows = useMemo(() => {
    const list = tab === 'fav' ? MENU.filter((m) => favourites.includes(m.id)) : MENU.filter((m) => m.kind === tab);
    const out: MenuItem[][] = [];
    for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
    return out;
  }, [tab, favourites]);

  return (
    <View style={{ flex: 1, paddingTop: top + 8 }}>
      <T brand style={{ fontSize: 30, marginHorizontal: 16 }}>
        {t('menu')}
      </T>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((x) => (
          <Pressable
            key={x.k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === x.k }}
            onPress={() => (tap(), setTab(x.k))}
            style={[styles.tab, tab === x.k && styles.tabOn]}
          >
            <T style={[{ fontFamily: F.brand, fontSize: 14 }, tab === x.k && { color: C.white }]}>{t(x.label)}</T>
          </Pressable>
        ))}
      </View>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.map((m) => m.id).join('|')}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 140 }}
        renderItem={({ item: row }) => (
          <View style={{ flexDirection: 'row' }}>
            {row.map((m) => (
              <MenuCard key={m.id} item={m} fav={favourites.includes(m.id)} />
            ))}
            {row.length === 1 && <View style={{ flex: 1 }} />}
          </View>
        )}
        ListEmptyComponent={<T style={{ textAlign: 'center', marginTop: 40, color: C.muted }}>{t('savedEmpty')}</T>}
      />
    </View>
  );
}

const MenuCard = memo(function MenuCard({ item, fav }: { item: MenuItem; fav: boolean }) {
  const { t, n, jd, rtl } = useT();
  const toggleFav = useStore((s) => s.toggleFav);
  const addToCart = useStore((s) => s.addToCart);
  const top = item.kind === 'sandwich' ? item.protein >= 40 : item.kind === 'salad' && item.protein >= 30;
  const open = () => {
    if (item.kind === 'toastie') {
      tap('success');
      addToCart(item.id, null);
    } else router.push({ pathname: '/build/[id]', params: { id: item.id } });
  };
  return (
    <Animated.View entering={E(FadeIn)} style={{ flex: 1, padding: 6 }}>
      <Pressable
        onPress={open}
        style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.97 }] }]}
        accessibilityRole="button"
        accessibilityLabel={`${n(item)}, ${t('kcalProtein', { k: item.kcal, p: item.protein })}, ${jd(item.price)}`}
      >
        <Image source={item.image} style={{ width: '100%', height: 104 }} contentFit="contain" transition={120} recyclingKey={item.id} />
        {top && <Badge text={item.kind === 'salad' ? t('leanProtein') : t('proteinPacked')} />}
        <T style={{ fontWeight: '800', marginTop: 4 }} numberOfLines={1}>
          {n(item)}
        </T>
        {/* the other language underneath, small */}
        <T style={{ color: C.muted, fontSize: 12, textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'ltr' : 'rtl' }} numberOfLines={1}>
          {rtl ? item.en : item.ar}
        </T>
        <T style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{t('kcalProtein', { k: item.kcal, p: item.protein })}</T>
        <View style={styles.bottom}>
          <T brand style={{ color: C.red, fontSize: 17 }}>
            {jd(item.price)}
          </T>
          <View style={styles.plus}>
            <T style={{ color: C.white, fontSize: 20, fontWeight: '800', lineHeight: 22, textAlign: 'center' }}>+</T>
          </View>
        </View>
      </Pressable>
      <Pressable onPress={() => (tap(), toggleFav(item.id))} hitSlop={10} style={styles.heart} accessibilityRole="button" accessibilityLabel={fav ? t('unsave') : t('save')}>
        <Icon name={fav ? 'heartOn' : 'heart'} color={C.red} size={22} />
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  tab: { paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: R.pill, backgroundColor: C.white },
  tabOn: { backgroundColor: C.red },
  card: { backgroundColor: C.white, borderRadius: R.l, padding: 12 },
  heart: { position: 'absolute', end: 16, top: 16, zIndex: 2, padding: 4 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  plus: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
});
