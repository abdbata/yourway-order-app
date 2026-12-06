import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, LangToggle, T } from '../../src/components/ui';
import { useT } from '../../src/i18n';
import { useStore } from '../../src/store';
import { C, HIT, R } from '../../src/theme';

const PHONE = /^(\+?962|0)?7[789]\d{7}$/; // Jordan mobile numbers

export default function Account() {
  const top = useSafeAreaInsets().top;
  const { t, jd, rtl } = useT();
  const profile = useStore((s) => s.profile);
  const orders = useStore((s) => s.orders);
  const signUp = useStore((s) => s.signUp);
  const deleteAccount = useStore((s) => s.deleteAccount);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const valid = name.trim().length >= 2 && PHONE.test(phone.replace(/\s/g, ''));

  const confirmDelete = () => {
    const go = () => deleteAccount();
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${t('deleteQ')}
${t('deleteMsg')}`)) go();
      return;
    }
    Alert.alert(t('deleteQ'), t('deleteMsg'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('del'), style: 'destructive', onPress: go },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 140, gap: 14 }} keyboardShouldPersistTaps="handled">
        <T brand style={{ fontSize: 30 }}>
          {t('account')}
        </T>

        <Card style={styles.row}>
          <T style={{ fontWeight: '800' }}>{t('language')}</T>
          <LangToggle />
        </Card>

        {!profile ? (
          <Card style={{ gap: 10 }}>
            <T brand style={{ fontSize: 20 }}>
              {t('joinFullTitle')}
            </T>
            <T style={{ color: C.muted }}>{t('joinFullSub')}</T>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('yourName')}
              autoComplete="name"
              textContentType="name"
              style={[styles.input, { textAlign: rtl ? 'right' : 'left' }]}
              accessibilityLabel={t('yourName')}
              placeholderTextColor={C.muted}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="07X XXX XXXX"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              style={[styles.input, { textAlign: rtl ? 'right' : 'left', writingDirection: 'ltr' }]}
              accessibilityLabel={t('mobile')}
              placeholderTextColor={C.muted}
            />
            {phone.length > 4 && !PHONE.test(phone.replace(/\s/g, '')) && <T style={{ color: C.red, fontSize: 12 }}>{t('badPhone')}</T>}
            <Btn label={t('joinBtn')} disabled={!valid} onPress={() => (signUp(name, phone), router.push('/rewards'))} />
            <T style={{ color: C.muted, fontSize: 11 }}>
              {t('consent')}
            </T>
          </Card>
        ) : (
          <Card>
            <T brand style={{ fontSize: 22 }}>
              {profile.name}
            </T>
            <T style={{ color: C.muted }}>{profile.phone}</T>
            <T style={{ color: C.muted }}>{t('memberId', { id: profile.memberId })}</T>
          </Card>
        )}

        <T brand style={{ fontSize: 20 }}>
          {t('history')}
        </T>
        {!orders.length && <T style={{ color: C.muted }}>{t('noOrders')}</T>}
        {orders.slice(0, 10).map((o) => (
          <Pressable key={o.id} onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })} accessibilityRole="button">
            <Card style={styles.row}>
              <View>
                <T style={{ fontWeight: '800' }}>{o.id}</T>
                <T style={{ color: C.muted, fontSize: 12 }}>{new Date(o.createdAt).toLocaleString(rtl ? 'ar-JO-u-nu-latn' : 'en-GB')}</T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T style={{ fontWeight: '800' }}>{jd(o.total)}</T>
                {o.pointsEarned > 0 && <T style={{ color: C.green, fontSize: 12 }}>+{o.pointsEarned} {t('pts')}</T>}
              </View>
            </Card>
          </Pressable>
        ))}

        <Card style={{ gap: 4 }}>
          <Link label={t('branches')} onPress={() => Linking.openURL('https://www.instagram.com/yourwayjo/')} />
          <Link label={t('privacy')} onPress={() => Linking.openURL('https://yourway.jo/privacy')} />
          <Link label={t('terms')} onPress={() => Linking.openURL('https://yourway.jo/terms')} />
          {profile && <Link label={t('deleteAcc')} danger onPress={confirmDelete} />}
        </Card>
        <T style={{ textAlign: 'center', color: C.muted, fontSize: 12 }}>{t('version', { v: Constants.expoConfig?.version ?? '1.0.0' })}</T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Link({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ minHeight: HIT, justifyContent: 'center' }} accessibilityRole={danger ? 'button' : 'link'}>
      <T style={[{ fontWeight: '600' }, danger && { color: C.red }]}>{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: HIT + 4, borderRadius: R.m, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 14, fontSize: 16, backgroundColor: C.cream, color: C.black },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
