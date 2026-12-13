/**
 * Uygulama Giriş Noktası ve Navigasyon Yapısı (App.js)
 *
 * - Plus Jakarta Sans modern tipografi yüklenir (`useFonts`).
 * - SQLite veritabanı (`initDatabase`) ve 50 Türk yemeği seed verisi hazırlanır.
 * - Oturum açılmadıysa -> AuthScreen (Giriş / Kayıt)
 * - İlk giriş / yeni kayıt -> OnboardingScreen (1. Evde Kişi Sayısı -> 2. Opsiyonel Spor/Beslenme Profili [Atla] -> 3. Alerjenler)
 * - Tamamlandıysa -> Ana Uygulama (Takvim • Sanal Buzdolabı • Profil) ve detay ekranları.
 */

import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { initDatabase } from './database/db';
import { COLORS, FONTS, SPACING } from './utils/theme';
import CustomButton from './components/CustomButton';

import AuthScreen from './screens/AuthScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import AllergenScreen from './screens/AllergenScreen';
import CalendarScreen from './screens/CalendarScreen';
import DayDetailScreen from './screens/DayDetailScreen';
import VirtualFridgeScreen from './screens/VirtualFridgeScreen';
import ProfileScreen from './screens/ProfileScreen';
import DatabaseViewerScreen from './screens/DatabaseViewerScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ user, onUserUpdated, onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: {
          backgroundColor: COLORS.surface,
        },
        headerTitleStyle: {
          fontFamily: FONTS.extraBold,
          color: COLORS.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        tabBarActiveTintColor: COLORS.primaryDeep,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.borderLight,
          borderTopWidth: 1,
          height: 66,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.bold,
          fontSize: 11,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'calendar-outline';
          if (route.name === 'CalendarTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'FridgeTab') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="CalendarTab"
        options={{ title: 'Yemek Takvimi', tabBarLabel: 'Takvim' }}
      >
        {(props) => <CalendarScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen
        name="FridgeTab"
        options={{ title: 'Haftalık Market Listesi', tabBarLabel: 'Market' }}
      >
        {(props) => <VirtualFridgeScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'Profil ve Ayarlar', tabBarLabel: 'Profil' }}
      >
        {(props) => (
          <ProfileScreen
            {...props}
            user={user}
            onUserUpdated={onUserUpdated}
            onLogout={onLogout}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const setupDb = async () => {
    setDbError(null);
    try {
      await initDatabase();
      setDbReady(true);
    } catch (err) {
      setDbError(err.message || 'Veritabanı başlatılamadı.');
    }
  };

  useEffect(() => {
    setupDb();
  }, []);

  const handleAuthSuccess = (user, shouldOnboard) => {
    setCurrentUser(user);
    setNeedsOnboarding(shouldOnboard);
  };

  const handleOnboardingComplete = (updatedUser) => {
    if (updatedUser) {
      setCurrentUser(updatedUser);
    } else {
      setCurrentUser((prev) => (prev ? { ...prev, onboarding_completed: 1 } : prev));
    }
    setNeedsOnboarding(false);
  };

  const handleUserUpdated = (updatedUser) => {
    if (updatedUser) setCurrentUser(updatedUser);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setNeedsOnboarding(false);
  };

  if (!dbReady || !fontsLoaded) {
    return (
      <SafeAreaProvider>
        <View style={styles.splash}>
          <StatusBar style="dark" />
          {dbError ? (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle" size={40} color={COLORS.danger} />
              <Text style={styles.errorTitle}>Veritabanı Başlatma Hatası</Text>
              <Text style={styles.errorDesc}>{dbError}</Text>
              <CustomButton title="Tekrar Dene" onPress={setupDb} style={{ marginTop: 16 }} />
            </View>
          ) : (
            <>
              <LinearGradient
                colors={COLORS.gradientHero}
                style={styles.splashLogo}
              >
                <Ionicons name="restaurant" size={38} color={COLORS.textInverse} />
              </LinearGradient>
              <Text style={styles.splashTitle}>Buzdolabı</Text>
              <ActivityIndicator
                size="large"
                color={COLORS.primaryDeep}
                style={{ marginTop: 20 }}
              />
              <Text style={styles.splashSub}>Akıllı beslenme veritabanı hazırlanıyor...</Text>
            </>
          )}
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.webOuter}>
        <View style={styles.webFrame}>
          <NavigationContainer>
        {!currentUser ? (
          <AuthScreen onAuthSuccess={handleAuthSuccess} />
        ) : needsOnboarding ? (
          <OnboardingScreen
            user={currentUser}
            isOnboarding={true}
            initialStep={1}
            onComplete={handleOnboardingComplete}
          />
        ) : (
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: COLORS.surface },
              headerTintColor: COLORS.primaryForest,
              headerTitleStyle: {
                fontFamily: FONTS.extraBold,
                color: COLORS.textPrimary,
                fontSize: 17,
              },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
              {(props) => (
                <MainTabs
                  {...props}
                  user={currentUser}
                  onUserUpdated={handleUserUpdated}
                  onLogout={handleLogout}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="DayDetail"
              options={{ title: 'Günlük Öğün Detayı', headerBackTitle: 'Takvim' }}
            >
              {(props) => <DayDetailScreen {...props} user={currentUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="EditPreferences"
              options={{ headerShown: false }}
            >
              {(props) => (
                <OnboardingScreen
                  {...props}
                  user={currentUser}
                  isOnboarding={false}
                  initialStep={1}
                  onComplete={handleUserUpdated}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="EditAllergens"
              options={{ title: 'Alerjen Tercihleri', headerBackTitle: 'Profil' }}
            >
              {(props) => <AllergenScreen {...props} user={currentUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="DatabaseViewer"
              component={DatabaseViewerScreen}
              options={{ title: 'SQLite Veritabanı', headerBackTitle: 'Profil' }}
            />
          </Stack.Navigator>
        )}
          </NavigationContainer>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E5EFEA' : COLORS.background,
    alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
  },
  webFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    backgroundColor: COLORS.background,
    ...(Platform.OS === 'web'
      ? {
          shadowColor: '#064E3B',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.14,
          shadowRadius: 30,
          overflow: 'hidden',
        }
      : {}),
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
  },
  splashLogo: {
    width: 82,
    height: 82,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  splashTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  splashSub: {
    marginTop: 12,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  errorCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.xl,
    borderRadius: 20,
    width: '100%',
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  errorDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
});
