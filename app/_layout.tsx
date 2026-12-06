import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useLang } from '../src/i18n';
import { C } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Direction is driven by the in-app language (root `direction` style below), so the
// OS must not mirror the app a second time on Arabic devices.
if (Platform.OS !== 'web') {
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
}

export default function Root() {
  const [loaded, error] = useFonts({ BalooBhaijaan2: require('../assets/BalooBhaijaan2.ttf') });
  const lang = useLang((s) => s.lang);
  const rtl = lang === 'ar';

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
  }, [rtl, lang]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.cream, direction: rtl ? 'rtl' : 'ltr' }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.cream, direction: rtl ? 'rtl' : 'ltr' },
          animation: rtl ? 'slide_from_left' : 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="build/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: true }} />
        <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
        <Stack.Screen name="order/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
