import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider, useApp, useTheme, tap } from './src/app';
import { store } from './src/store';
import { Icon } from './src/ui/icons';
import { DialogHost, PopupHost } from './src/ui/hosts';
import { t } from './src/i18n';
import { ForgotScreen, LoginScreen, RegisterScreen, ResetScreen, WelcomeScreen } from './src/screens/auth';
import { HomeScreen, MenuScreen, ProfileScreen } from './src/screens/home';
import { ProductDetailScreen, ProductFormScreen, ProductsScreen } from './src/screens/products';
import { SalesScreen } from './src/screens/sales';
import { NotificationsScreen } from './src/screens/notifications';
import { ReportsScreen } from './src/screens/reports';
import { ActivityScreen, CalculatorScreen, EditHubScreen, EditProfileScreen, PasswordScreen, SettingsScreen, StoreScreen } from './src/screens/misc';
import { ContactScreen } from './src/screens/contact';
import { AppSettingsScreen, AuditScreen, BroadcastScreen, CategoriesScreen, UserDetailScreen, UsersScreen } from './src/screens/admin';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const logo = require('./assets/logo.png');

/** Navigasi bawah: latar hijau tua dengan penanda bulat di menu aktif. */
function TabBar({ state, navigation }: any) {
  const C = useTheme();
  const insets = useSafeAreaInsets();
  const items: Record<string, [string, string, string]> = { Dashboard: ['home', 'home_on', 'Dashboard'], Menu: ['menu', 'menu_on', 'Menu'], Profil: ['user', 'user_on', 'Profil'] };
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.header, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 8), paddingHorizontal: 8 }}>
      {state.routes.map((r: any, i: number) => {
        const on = state.index === i;
        const [off, onIcon, label] = items[r.name];
        return (
          <Pressable key={r.key} onPress={() => { tap(); if (!on) navigation.navigate(r.name); }} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: 62, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.navIndicator : 'transparent' }}>
              <Icon name={on ? onIcon : off} size={22} color={on ? '#fff' : C.navOff} />
            </View>
            <Text style={{ color: on ? '#fff' : C.navOff, fontSize: 12, fontWeight: on ? '700' : '500', marginTop: 3 }}>{t(label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
function Tabs() {
  return (
    <Tab.Navigator id={undefined as any} tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Dashboard" component={HomeScreen} />
      <Tab.Screen name="Menu" component={MenuScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const opts = { headerShown: false, animation: 'slide_from_right' as const };
function MainStack() {
  return (
    <Stack.Navigator id={undefined as any} screenOptions={opts}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Products" component={ProductsScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="ProductForm" component={ProductFormScreen} />
      <Stack.Screen name="Sales" component={SalesScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Calculator" component={CalculatorScreen} />
      <Stack.Screen name="Activity" component={ActivityScreen} />
      <Stack.Screen name="EditHub" component={EditHubScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Store" component={StoreScreen} />
      <Stack.Screen name="Password" component={PasswordScreen} options={({ route }: any) => ({ gestureEnabled: !route.params?.forced })} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Contact" component={ContactScreen} />
      <Stack.Screen name="Users" component={UsersScreen} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Broadcast" component={BroadcastScreen} />
      <Stack.Screen name="Audit" component={AuditScreen} />
      <Stack.Screen name="AppSettings" component={AppSettingsScreen} />
    </Stack.Navigator>
  );
}
function AuthStack() {
  return (
    <Stack.Navigator id={undefined as any} screenOptions={{ ...opts, animation: 'fade_from_bottom' }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Forgot" component={ForgotScreen} />
      <Stack.Screen name="Reset" component={ResetScreen} />
    </Stack.Navigator>
  );
}

/** Layar pembuka: logo membesar, teks naik, loading bar. */
function Splash() {
  const scale = useRef(new Animated.Value(0.5)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 600, delay: 350, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <LinearGradient colors={['#0A5537', '#0F6B45', '#2FA172']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <StatusBar style="light" />
      <Animated.View style={{ width: 176, height: 176, borderRadius: 34, backgroundColor: '#fff', padding: 14, elevation: 12, transform: [{ scale }] }}>
        <Image source={logo} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
      </Animated.View>
      <Animated.View style={{ alignItems: 'center', opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
        <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 26 }}>WarungKu</Text>
        <Text style={{ color: '#CFE8DB', fontSize: 14, marginTop: 6 }}>Kelola warung lebih mudah dan efisien</Text>
      </Animated.View>
    </LinearGradient>
  );
}

function Root() {
  const { signedIn, dark, C } = useApp();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: C.bg, card: C.surface, text: C.text, border: C.line, primary: C.green } };
  return (
    <NavigationContainer theme={theme}>
      {signedIn ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const started = Date.now();
    store.init().then(() => setTimeout(() => setReady(true), Math.max(0, 1900 - (Date.now() - started))));
  }, []);
  return (
    <SafeAreaProvider>
      {!ready ? <Splash /> : (
        <AppProvider>
          <Root />
          <PopupHost />
          <DialogHost />
        </AppProvider>
      )}
    </SafeAreaProvider>
  );
}
