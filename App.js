// App.js
// Veritabanı başlatma, oturum yönetimi, Onboarding ve Ana Alt Sekme (Bottom Tab) Navigasyonu

import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { initDatabase } from './database/db';
import { COLORS } from './utils/theme';

import AuthScreen from './screens/AuthScreen';
import AllergenScreen from './screens/AllergenScreen';
import CalendarScreen from './screens/CalendarScreen';
import DayDetailScreen from './screens/DayDetailScreen';
import VirtualFridgeScreen from './screens/VirtualFridgeScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Takvim + Gün Detay Stack Navigasyonu
function CalendarStack({ user }) {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.card },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '800' },
      }}
    >
      <Stack.Screen name="CalendarMain" options={{ headerShown: false }}>
        {(props) => <CalendarScreen {...props} user={user} />}
      </Stack.Screen>
      <Stack.Screen
        name="DayDetail"
        options={({ route }) => ({
          title: `${route.params.dayNumber}. Gün Detayı`,
        })}
      >
        {(props) => <DayDetailScreen {...props} user={user} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

// Ana Uygulama Alt Sekmeleri
function MainTabs({ user, onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primaryDark,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'calendar';
          if (route.name === 'Takvim') iconName = 'calendar';
          else if (route.name === 'Buzdolabi') iconName = 'cart';
          else if (route.name === 'Alerjenler') iconName = 'shield-checkmark';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Takvim" options={{ title: 'Yemek Takvimi' }}>
        {() => <CalendarStack user={user} />}
      </Tab.Screen>
      <Tab.Screen name="Buzdolabi" options={{ title: 'Sanal Buzdolabı' }}>
        {() => <VirtualFridgeScreen user={user} />}
      </Tab.Screen>
      <Tab.Screen name="Alerjenler" options={{ title: 'Alerjen / Profil' }}>
        {() => (
          <AllergenScreen
            user={user}
            isOnboarding={false}
            onLogout={onLogout}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();
        setDbReady(true);
      } catch (err) {
        console.error('Veritabanı başlatma hatası:', err);
      }
    };
    setup();
  }, []);

  if (!dbReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.splashText}>Veritabanı ve tarifler hazırlanıyor...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NavigationContainer>
        {!currentUser ? (
          <AuthScreen
            onAuthSuccess={(user, isNewUser) => {
              setCurrentUser(user);
              setNeedsOnboarding(isNewUser);
            }}
          />
        ) : needsOnboarding ? (
          <AllergenScreen
            user={currentUser}
            isOnboarding={true}
            onCompleteOnboarding={() => setNeedsOnboarding(false)}
          />
        ) : (
          <MainTabs
            user={currentUser}
            onLogout={() => {
              setCurrentUser(null);
              setNeedsOnboarding(false);
            }}
          />
        )}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  splashText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});