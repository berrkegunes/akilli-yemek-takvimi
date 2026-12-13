/**
 * Modern Giriş ve Kayıt Ekranı (screens/AuthScreen.js)
 * Zümrüt gradient üst karşılama, Plus Jakarta Sans tipografi ve SQLite `users` doğrulaması.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { loginUser, registerUser } from '../database/db';
import CustomButton from '../components/CustomButton';

export default function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
  };

  const handleSubmit = async () => {
    setError('');

    if (isRegister && fullName.trim().length < 2) {
      setError('Lütfen adınızı ve soyadınızı girin.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < 4) {
      setError('Şifre en az 4 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const newUser = await registerUser({ fullName, email, password });
        onAuthSuccess(newUser, true);
      } else {
        const user = await loginUser({ email, password });
        const needsOnboarding = user.onboarding_completed === 0;
        onAuthSuccess(user, needsOnboarding);
      }
    } catch (err) {
      setError(err.message || 'Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Yenilikçi Gradient Marka Alanı */}
          <LinearGradient
            colors={COLORS.gradientHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.logoGlass}>
              <Ionicons name="restaurant" size={30} color={COLORS.textInverse} />
            </View>
            <Text style={styles.brandBadge}>AKILLI BESLENME ASİSTANI</Text>
            <Text style={styles.appTitle}>Buzdolabı</Text>
            <Text style={styles.appSubtitle}>
              Kişi sayısına, kalori hedefine ve raf ömrüne göre 30 günlük akıllı yemek takvimi
            </Text>
          </LinearGradient>

          {/* Form Kartı */}
          <View style={styles.card}>
            {/* Modern Pill Sekme Seçici */}
            <View style={styles.segmentWrap}>
              <TouchableOpacity
                onPress={() => switchMode('login')}
                style={[styles.segmentBtn, !isRegister && styles.segmentBtnActive]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    !isRegister && styles.segmentTextActive,
                  ]}
                >
                  Giriş Yap
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => switchMode('register')}
                style={[styles.segmentBtn, isRegister && styles.segmentBtnActive]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    isRegister && styles.segmentTextActive,
                  ]}
                >
                  Kayıt Ol
                </Text>
              </TouchableOpacity>
            </View>

            {isRegister ? (
              <View style={styles.field}>
                <Text style={styles.label}>Ad Soyad</Text>
                <View style={styles.inputWrap}>
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={COLORS.textMuted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Örn: Miray Özdemir"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>E-posta Adresi</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={COLORS.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="ornek@eposta.com"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Şifre</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={COLORS.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="En az 4 karakter"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <CustomButton
              title={isRegister ? 'Hesap Oluştur ve Kişiselleştir' : 'Giriş Yap'}
              icon={isRegister ? 'arrow-forward' : 'log-in-outline'}
              onPress={handleSubmit}
              loading={loading}
              style={styles.submitBtn}
            />

            <TouchableOpacity
              onPress={() => switchMode(isRegister ? 'login' : 'register')}
              style={styles.switchLink}
            >
              <Text style={styles.switchLinkText}>
                {isRegister
                  ? 'Zaten hesabın var mı? Giriş yap'
                  : 'Hesabın yok mu? Hemen kayıt ol'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Modern Özellik Hapları */}
          <View style={styles.featuresRow}>
            {[
              { icon: 'people-outline', label: 'Aile Porsiyonu' },
              { icon: 'flame-outline', label: 'Kalori Hesabı' },
              { icon: 'snow-outline', label: 'Sanal Buzdolabı' },
            ].map((feat) => (
              <View key={feat.label} style={styles.featurePill}>
                <Ionicons name={feat.icon} size={15} color={COLORS.primaryDeep} />
                <Text style={styles.featureText}>{feat.label}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    paddingVertical: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    ...SHADOWS.lg,
  },
  logoGlass: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  brandBadge: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: COLORS.primarySoft,
    marginBottom: 4,
  },
  appTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    color: COLORS.textInverse,
    letterSpacing: -0.4,
  },
  appSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: '#D1FAE5',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.md,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.sm,
  },
  segmentText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    fontFamily: FONTS.bold,
    color: COLORS.primaryForest,
  },
  field: {
    marginBottom: SPACING.md,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    height: 50,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
    color: COLORS.textPrimary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.danger,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
  switchLink: {
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  switchLinkText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.primaryDeep,
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: SPACING.lg,
  },
  featurePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  featureText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
