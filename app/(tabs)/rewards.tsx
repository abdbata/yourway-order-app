import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { E, Badge, Btn, Card, Progress, Stamps, T, tap } from '../../src/components/ui';
import { CHALLENGES, POINTS_PER_JD, REWARDS, STAMPS_FOR_FREE, TIERS, tierFor } from '../../src/data/loyalty';
import { useT } from '../../src/i18n';
import { useStore } from '../../src/store';
import { C, R } from '../../src/theme';

export default function Rewards() {
  const top = useSafeAreaInsets().top;
  const { t, n, rtl } = useT();
  const profile = useStore((s) => s.profile);
  const points = useStore((s) => s.points);
  const lifetime = useStore((s) => s.lifetime);
  const stamps = useStore((s) => s.stamps);
  const orders = useStore((s) => s.orders);
  const claimed = useStore((s) => s.claimedChallenges);
  const redeem = useStore((s) => s.redeem);
  const claim = useStore((s) => s.claimChallenge);
  const { tier, next, progress } = tierFor(lifetime);

  return (
    <ScrollView contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 140, gap: 14 }}>
      <T brand style={{ fontSize: 30 }}>
        {t('rewards')}
      </T>

      {/* Member card */}
      <Animated.View entering={E(FadeInDown)} style={styles.member}>
        <View style={{ flex: 1, gap: 4 }}>
          <T style={{ color: C.yellow, fontWeight: '800', letterSpacing: rtl ? 0 : 1 }}>{t('club', { tier: rtl ? tier.ar : tier.en.toUpperCase() })}</T>
          <T brand style={{ color: C.white, fontSize: 40, lineHeight: 48 }}>
            {points.toLocaleString('en')}
          </T>
          <T style={{ color: '#FFE3E5' }}>{t('pointsPer', { n: POINTS_PER_JD * tier.multiplier })}</T>
          <View style={{ marginTop: 8 }}>
            <Progress value={progress} color={C.yellow} track="rgba(255,255,255,0.25)" />
          </View>
          <T style={{ color: '#FFE3E5', fontSize: 12 }}>{next ? t('toTier', { n: (next.min - lifetime).toLocaleString('en'), tier: n(next) }) : t('goldMember')}</T>
        </View>
        {profile && (
          <View style={styles.qr} accessibilityLabel={t('memberQr')}>
            <QRCode value={`YW-MEMBER:${profile.memberId}`} size={86} />
            <T style={{ fontSize: 10, color: C.muted, marginTop: 4 }}>{profile.memberId}</T>
          </View>
        )}
      </Animated.View>

      {!profile && (
        <Card style={{ backgroundColor: C.yellow }}>
          <T brand style={{ fontSize: 20 }}>
            {t('joinTitle')}
          </T>
          <T style={{ marginBottom: 10 }}>{t('joinSub')}</T>
          <Btn label={t('joinClub')} onPress={() => router.push('/account')} />
        </Card>
      )}

      <Card>
        <T brand style={{ fontSize: 18 }}>
          {t('stampCard')}
        </T>
        <T style={{ color: C.muted, marginBottom: 10 }}>{t('stampExplain', { n: STAMPS_FOR_FREE })}</T>
        <Stamps filled={stamps} total={STAMPS_FOR_FREE} />
      </Card>

      <T brand style={{ fontSize: 22 }}>
        {t('spend')}
      </T>
      {REWARDS.map((r, i) => {
        const can = points >= r.cost;
        return (
          <Animated.View key={r.id} entering={E(FadeInDown.delay(i * 50))}>
            <Card style={styles.reward}>
              <T style={{ fontSize: 34 }}>{r.emoji}</T>
              <View style={{ flex: 1 }}>
                <T style={{ fontWeight: '800' }}>{n(r)}</T>
                <View style={{ marginTop: 6 }}>
                  <Progress value={Math.min(1, points / r.cost)} height={6} color={can ? C.green : C.red} />
                </View>
              </View>
              <Btn
                label={`${r.cost}`}
                kind={can ? 'primary' : 'ghost'}
                disabled={!can}
                accessibilityLabel={t('redeemFor', { x: n(r), n: r.cost })}
                onPress={() => {
                  if (redeem(r.id)) {
                    tap('success');
                    router.push('/cart');
                  }
                }}
              />
            </Card>
          </Animated.View>
        );
      })}

      <T brand style={{ fontSize: 22 }}>
        {t('challenges')}
      </T>
      {CHALLENGES.map((c) => {
        const have = Math.min(c.measure(orders), c.target);
        const done = have >= c.target;
        const got = claimed.includes(c.id);
        return (
          <Card key={c.id} style={styles.reward}>
            <View style={{ flex: 1, gap: 6 }}>
              <T style={{ fontWeight: '800' }}>{n(c)}</T>
              <Progress value={have / c.target} height={6} color={C.gold} />
              <T style={{ color: C.muted, fontSize: 12 }}>
                {have}/{c.target} · +{c.bonus} {t('pts')}
              </T>
            </View>
            {got ? <Badge text={t('claimed')} bg={C.green} fg={C.white} /> : <Btn label={t('claim')} disabled={!done || !profile} onPress={() => (tap('success'), claim(c.id))} />}
          </Card>
        );
      })}

      <T brand style={{ fontSize: 22 }}>
        {t('tiers')}
      </T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {TIERS.map((x) => (
          <View key={x.id} style={[styles.tier, x.id === tier.id && { borderColor: C.red }]}>
            <T brand style={{ color: x.id === 'gold' ? C.gold : x.id === 'silver' ? C.silver : C.bronze, fontSize: 18 }}>
              {n(x)}
            </T>
            <T style={{ fontSize: 11, color: C.muted }}>{t('ptsPlus', { n: x.min.toLocaleString('en') })}</T>
            {(rtl ? x.perksAr : x.perks).map((p) => (
              <T key={p} style={{ fontSize: 12, marginTop: 4 }}>
                • {p}
              </T>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  member: { backgroundColor: C.red, borderRadius: R.l, padding: 18, flexDirection: 'row', gap: 12, alignItems: 'center' },
  qr: { backgroundColor: C.white, padding: 8, borderRadius: 12, alignItems: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tier: { flex: 1, backgroundColor: C.white, borderRadius: R.m, padding: 10, borderWidth: 2, borderColor: 'transparent' },
});
