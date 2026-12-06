import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { BounceIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { E, Btn, Card, Icon, T } from '../../src/components/ui';
import { STATUS_KEY, useT } from '../../src/i18n';
import type { Order } from '../../src/data/types';
import { useStore } from '../../src/store';
import { C } from '../../src/theme';

const FLOW: Order['status'][] = ['received', 'preparing', 'ready', 'collected'];

export default function OrderStatus() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t, jd } = useT();
  const order = useStore((s) => s.orders.find((o) => o.id === id));
  const advance = useStore((s) => s.advanceOrder);

  // Demo only: simulates the kitchen. In production the status comes from the POS via push / websocket.
  useEffect(() => {
    if (!order || order.status === 'ready' || order.status === 'collected') return;
    const tm = setTimeout(() => advance(order.id), 4000);
    return () => clearTimeout(tm);
  }, [order, advance]);

  if (!order) return null;
  const idx = FLOW.indexOf(order.status);

  return (
    <View style={{ flex: 1, backgroundColor: C.red, paddingTop: insets.top + 20, paddingHorizontal: 16 }}>
      <Animated.View entering={E(BounceIn)} style={{ alignItems: 'center' }}>
        <View style={styles.tick}>
          <Icon name="check" color={C.red} size={44} />
        </View>
        <T brand style={{ color: C.white, fontSize: 30, marginTop: 10 }}>
          {t('order')} {order.id}
        </T>
        <T style={{ color: '#FFE3E5', textAlign: 'center' }}>
          {t(order.pickup === 'pickup' ? 'orderInfoPickup' : 'orderInfoDine', { p: jd(order.total) })}
        </T>
      </Animated.View>

      {order.pointsEarned > 0 && <PointsBurst pts={order.pointsEarned} stamps={order.stampsEarned} />}

      <Animated.View entering={E(FadeInDown.delay(250))}>
        <Card style={{ marginTop: 16 }}>
          {FLOW.map((f, i) => (
            <View key={f} style={styles.stepRow} accessibilityLabel={t(STATUS_KEY[f])}>
              <View style={[styles.dot, i <= idx && { backgroundColor: C.red, borderColor: C.red }]}>{i <= idx && <Icon name="check" color={C.white} size={14} />}</View>
              <T style={[{ fontWeight: i === idx ? '800' : '500' }, i > idx && { color: C.muted }]}>{t(STATUS_KEY[f])}</T>
            </View>
          ))}
          <View style={{ alignItems: 'center', marginTop: 12, gap: 6 }}>
            <QRCode value={`YW-ORDER:${order.id}`} size={120} color={C.black} backgroundColor={C.white} />
            <T style={{ color: C.muted, fontSize: 12 }}>{t('showCounter')}</T>
          </View>
        </Card>
      </Animated.View>

      <View style={{ flex: 1 }} />
      <View style={{ gap: 10, paddingBottom: insets.bottom + 16 }}>
        {order.status === 'ready' && <Btn label={t('collected')} kind="yellow" onPress={() => advance(order.id)} />}
        <Btn label={t('backHome')} kind="dark" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}

function PointsBurst({ pts, stamps }: { pts: number; stamps: number }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(500, withSequence(withTiming(1.25, { duration: 260 }), withTiming(1, { duration: 200 }), withRepeat(withTiming(1.06, { duration: 700 }), 4, true)));
  }, [s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const { t } = useT();
  return (
    <Animated.View style={[styles.burst, st]}>
      <T brand style={{ fontSize: 26, color: C.black }}>
        {t('plusPoints', { n: pts })}
      </T>
      {stamps > 0 && <T style={{ fontWeight: '700' }}>{t('plusStamps', { n: stamps })}</T>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tick: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  burst: { alignSelf: 'center', marginTop: 16, backgroundColor: C.yellow, borderRadius: 20, paddingHorizontal: 24, paddingVertical: 10, alignItems: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
});
