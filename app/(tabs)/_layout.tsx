import { Tabs, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Icon, T } from '../../src/components/ui';
import { cartCount, cartTotal, useStore } from '../../src/store';
import { useT } from '../../src/i18n';
import { C, F } from '../../src/theme';

export default function TabsLayout() {
  const { t } = useT();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: C.red,
          tabBarInactiveTintColor: C.muted,
          tabBarLabelStyle: { fontFamily: F.brand, fontSize: 12 },
          tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, height: 62 + bottom, paddingTop: 6, paddingBottom: bottom + 6 },
          sceneStyle: { backgroundColor: C.cream },
          lazy: true,
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('home'), tabBarIcon: ({ color }) => <Icon name="home" color={color as string} /> }} />
        <Tabs.Screen name="menu" options={{ title: t('menu'), tabBarIcon: ({ color }) => <Icon name="menu" color={color as string} /> }} />
        <Tabs.Screen name="rewards" options={{ title: t('rewards'), tabBarIcon: ({ color }) => <Icon name="gift" color={color as string} /> }} />
        <Tabs.Screen name="account" options={{ title: t('account'), tabBarIcon: ({ color }) => <Icon name="user" color={color as string} /> }} />
      </Tabs>
      <CartFab />
    </View>
  );
}

/** Floating basket that appears as soon as something is in the cart. */
function CartFab() {
  const cart = useStore((s) => s.cart);
  const { t, jd } = useT();
  const n = cartCount(cart);
  if (!n) return null;
  return (
    <Animated.View entering={ZoomIn.springify()} style={styles.wrap} pointerEvents="box-none">
      <Pressable accessibilityRole="button" accessibilityLabel={t('basketOpen', { n })} onPress={() => router.push('/cart')} style={styles.fab}>
        <Icon name="bag" color={C.white} />
        <T brand style={{ color: C.white, fontSize: 16 }}>
          {n} · {jd(cartTotal(cart))}
        </T>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', end: 16, bottom: 84 },
  fab: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.red, paddingHorizontal: 18, height: 52, borderRadius: 26, shadowColor: C.red, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
});
