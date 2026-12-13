/**
 * Modern Profil ve Ayarlar Ekranı (screens/ProfileScreen.js)
 * - Hane kişi sayısı (anlık +/- güncelleme ile SQLite & Sanal Buzdolabı senkronizasyonu)
 * - Opsiyonel Beslenme / Spor Profili yönetimi
 * - Aile Alerjen Profili düzenleme
 * - SQLite Veritabanı Görüntüleyici (sunum için)
 * - Takvim yenileme ve çıkış yapma
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import { getDietProfileMeta } from '../utils/constants';
import {
  getUserAllergens,
  getUserMealPlan,
  getVirtualFridgeIngredients,
  updateUserPreferences,
} from '../database/db';
import { generateAndSave30DayPlan } from '../utils/mealPlanner';
import CustomButton from '../components/CustomButton';

export default function ProfileScreen({ user, onUserUpdated, onLogout, navigation }) {
  const [allergens, setAllergens] = useState([]);
  const [stats, setStats] = useState({ activeMeals: 0, uniqueIngredients: 0, avgKcal: 0 });
  const [regenerating, setRegenerating] = useState(false);

  const householdSize = user?.household_size || 1;
  const dietMeta = getDietProfileMeta(user?.diet_profile);

  const loadProfileData = useCallback(async () => {
    if (!user?.id) return;
    const [userAllergens, planRows, fridgeItems] = await Promise.all([
      getUserAllergens(user.id),
      getUserMealPlan(user.id),
      getVirtualFridgeIngredients(user.id),
    ]);
    const activeRows = planRows.filter((r) => r.is_active === 1);
    const totalKcal = activeRows.reduce((s, r) => s + (Number(r.calories) || 0), 0);

    setAllergens(userAllergens);
    setStats({
      activeMeals: activeRows.length,
      uniqueIngredients: fridgeItems.length,
      avgKcal: Math.round(totalKcal / 30),
    });
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const handleAdjustHousehold = async (delta) => {
    const next = Math.max(1, Math.min(12, householdSize + delta));
    if (next === householdSize) return;
    const updated = await updateUserPreferences(user.id, {
      householdSize: next,
      dietProfile: user?.diet_profile || 'standart',
    });
    if (onUserUpdated) onUserUpdated(updated);
  };

  const handleRegeneratePlan = () => {
    showAlert(
      'Takvimi Yeniden Oluştur',
      `${householdSize} kişilik haneniz ve ${dietMeta.shortLabel} profilinize göre yeni bir 30 günlük takvim oluşturulsun mu?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Oluştur',
          onPress: async () => {
            setRegenerating(true);
            try {
              await generateAndSave30DayPlan(user.id, true);
              await loadProfileData();
              showAlert('Başarılı', '30 günlük yemek takviminiz yenilendi!');
            } catch (err) {
              showAlert('Hata', err.message);
            } finally {
              setRegenerating(false);
            }
          },
        },
      ]
    );
  };

  const handleLogoutPress = () => {
    showAlert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istiyor musunuz?', [
      { text: 'İptal', style: 'cancel' },
      { text: 'Çıkış Yap', style: 'destructive', onPress: onLogout },
    ]);
  };

  const initials = (user?.full_name || 'K')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Gradient Profil Kartı */}
        <LinearGradient
          colors={COLORS.gradientHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.fullName}>{user?.full_name}</Text>
          <Text style={styles.email}>{user?.email}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgKcal}</Text>
              <Text style={styles.statLabel}>Ort. kcal/gün</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.activeMeals}</Text>
              <Text style={styles.statLabel}>Aktif Yemek</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.uniqueIngredients}</Text>
              <Text style={styles.statLabel}>Malzeme</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Evde Yaşayan Kişi Sayısı & Beslenme Profili */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="people-outline" size={20} color={COLORS.primaryDeep} />
            <Text style={styles.sectionTitle}>Hane & Beslenme Profili</Text>
          </View>

          <View style={styles.householdRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Evde Yaşayan Kişi Sayısı</Text>
              <Text style={styles.rowSub}>Alışveriş ve maksimum tabak hesabı buna göre ölçeklenir</Text>
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => handleAdjustHousehold(-1)}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={18} color={COLORS.primaryForest} />
              </TouchableOpacity>
              <Text style={styles.stepValue}>{householdSize}</Text>
              <TouchableOpacity
                onPress={() => handleAdjustHousehold(1)}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={18} color={COLORS.primaryForest} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.dietRow}>
            <View style={styles.dietIconBox}>
              <Ionicons name={dietMeta.icon} size={18} color={COLORS.primaryDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{dietMeta.title}</Text>
              <Text style={styles.rowSub}>
                Günlük hedef: ~{dietMeta.targetCalories} kcal • {dietMeta.tag}
              </Text>
            </View>
          </View>

          <CustomButton
            title="Hane ve Beslenme Profilini Düzenle"
            variant="secondary"
            icon="options-outline"
            onPress={() => navigation.navigate('EditPreferences')}
            style={styles.cardBtn}
          />
        </View>

        {/* Alerjen Profili */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.primaryDeep} />
            <Text style={styles.sectionTitle}>Aile Alerjen Profili</Text>
          </View>

          {allergens.length === 0 ? (
            <Text style={styles.sectionDesc}>
              Kayıtlı alerjeniniz bulunmuyor. Tüm Türk mutfağı tarifleri takviminize dahil edilebilir.
            </Text>
          ) : (
            <View style={styles.chipsWrap}>
              {allergens.map((name) => (
                <View key={name} style={styles.allergenPill}>
                  <Ionicons name="close-circle" size={14} color={COLORS.danger} />
                  <Text style={styles.allergenPillText}>{name}</Text>
                </View>
              ))}
            </View>
          )}

          <CustomButton
            title="Alerjen Tercihlerini Düzenle"
            variant="outline"
            icon="create-outline"
            onPress={() => navigation.navigate('EditAllergens')}
            style={styles.cardBtn}
          />
        </View>

        {/* Takvim & SQLite Araçları */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="server-outline" size={20} color={COLORS.primaryDeep} />
            <Text style={styles.sectionTitle}>Takvim & Veritabanı Araçları</Text>
          </View>
          <Text style={styles.sectionDesc}>
            Takviminizi yeniden oluşturabilir veya tüm 8 SQLite tablosunu (users, meals, meal_plans, weekly_preferences vb.) canlı inceleyebilirsiniz.
          </Text>

          <CustomButton
            title="SQLite Veritabanı Tablolarını Görüntüle"
            variant="secondary"
            icon="grid-outline"
            onPress={() => navigation.navigate('DatabaseViewer')}
            style={styles.cardBtn}
          />
          <CustomButton
            title="30 Günlük Takvimi Yeniden Oluştur"
            variant="outline"
            icon="refresh-outline"
            loading={regenerating}
            onPress={handleRegeneratePlan}
            style={{ marginTop: SPACING.sm }}
          />
        </View>

        <CustomButton
          title="Hesaptan Çıkış Yap"
          variant="danger"
          icon="log-out-outline"
          onPress={handleLogoutPress}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  heroCard: {
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    ...SHADOWS.lg,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm + 2,
  },
  avatarText: {
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    color: COLORS.textInverse,
  },
  fullName: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: COLORS.textInverse,
  },
  email: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: '#D1FAE5',
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: RADIUS.md,
    paddingVertical: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.textInverse,
  },
  statLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: '#D1FAE5',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15.5,
    color: COLORS.textPrimary,
  },
  sectionDesc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  householdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: SPACING.md,
  },
  rowLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.8,
    color: COLORS.textSecondary,
    marginTop: 2,
    paddingRight: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 10,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    color: COLORS.primaryForest,
    minWidth: 22,
    textAlign: 'center',
  },
  dietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dietIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  allergenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  allergenPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.danger,
  },
  cardBtn: {
    marginTop: SPACING.md,
  },
});
