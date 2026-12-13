/**
 * Modern 1 Aylık Yemek Takvimi Ana Ekranı (screens/CalendarScreen.js)
 * Zümrüt gradient özet kartı (hane kişi sayısı, beslenme profili, günlük ortalama kalori),
 * haftalık filtreler ve her günde toplam kalori gösteren 30 günlük takvim ızgarası.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import {
  WEEKS,
  WEEKLY_FRESH_CATEGORIES,
  getDietProfileMeta,
  getWeekMeta,
} from '../utils/constants';
import {
  getUserAllergens,
  getUserMealPlan,
  getWeeklyPreferences,
  hasMealPlan,
  saveWeeklyPreference,
} from '../database/db';
import {
  generateAndSave30DayPlan,
  regenerateWeekPlan,
} from '../utils/mealPlanner';
import DayCard from '../components/DayCard';
import WeeklyFreshPreferencesCard from '../components/WeeklyFreshPreferencesCard';

const WEEK_FILTERS = [
  { key: 'all', weekNumber: null, label: 'Tümü (1-30)', min: 1, max: 30 },
  ...WEEKS.map((w) => ({
    key: w.key,
    weekNumber: w.weekNumber,
    label: `${w.label} (${w.minDay}-${w.maxDay})`,
    min: w.minDay,
    max: w.maxDay,
  })),
];

export default function CalendarScreen({ user, navigation }) {
  const [planRows, setPlanRows] = useState([]);
  const [allergens, setAllergens] = useState([]);
  const [weeklyPrefs, setWeeklyPrefs] = useState({ 1: [], 2: [], 3: [], 4: [] });
  const [selectedWeek, setSelectedWeek] = useState('all');
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [updatingWeek, setUpdatingWeek] = useState(false);

  const householdSize = user?.household_size || 1;
  const dietMeta = getDietProfileMeta(user?.diet_profile);

  const loadCalendarData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const exists = await hasMealPlan(user.id);
      if (!exists) {
        await generateAndSave30DayPlan(user.id, false);
      }
      const [rows, userAllergens, prefs] = await Promise.all([
        getUserMealPlan(user.id),
        getUserAllergens(user.id),
        getWeeklyPreferences(user.id),
      ]);
      setPlanRows(rows);
      setAllergens(userAllergens);
      setWeeklyPrefs(prefs);
    } catch (err) {
      showAlert('Hata', err.message || 'Takvim yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadCalendarData();
    }, [loadCalendarData])
  );

  const daysData = useMemo(() => {
    const grouped = {};
    for (let d = 1; d <= 30; d++) {
      grouped[d] = [];
    }
    for (const row of planRows) {
      if (grouped[row.day_number]) {
        grouped[row.day_number].push(row);
      }
    }

    const activeFilter =
      WEEK_FILTERS.find((w) => w.key === selectedWeek) || WEEK_FILTERS[0];

    const list = [];
    for (let d = activeFilter.min; d <= activeFilter.max; d++) {
      list.push({ dayNumber: d, meals: grouped[d] });
    }
    return list;
  }, [planRows, selectedWeek]);

  const { activeMealsCount, avgDailyKcal } = useMemo(() => {
    const active = planRows.filter((r) => r.is_active === 1);
    const totalKcal = active.reduce((acc, r) => acc + (Number(r.calories) || 0), 0);
    return {
      activeMealsCount: active.length,
      avgDailyKcal: Math.round(totalKcal / 30),
    };
  }, [planRows]);

  const activeWeekFilter = useMemo(
    () => WEEK_FILTERS.find((w) => w.key === selectedWeek) || WEEK_FILTERS[0],
    [selectedWeek]
  );

  const lockedCategories = useMemo(() => {
    const locks = {};
    const lowerAllergens = new Set(allergens.map((a) => a.toLowerCase()));
    if (lowerAllergens.has('deniz ürünleri')) {
      locks['Balık'] = 'Alerjen profili';
    }
    if (user?.diet_profile === 'vejetaryen') {
      locks['Balık'] = 'Vejetaryen profil';
      locks['Beyaz Et'] = 'Vejetaryen profil';
      locks['Kırmızı Et'] = 'Vejetaryen profil';
    }
    return locks;
  }, [allergens, user?.diet_profile]);

  const handleToggleWeeklyCategory = async (categoryKey) => {
    const weekNumber = activeWeekFilter.weekNumber;
    if (!weekNumber || lockedCategories[categoryKey]) return;

    const currentExcluded = weeklyPrefs[weekNumber] || [];
    const nextExcluded = currentExcluded.includes(categoryKey)
      ? currentExcluded.filter((c) => c !== categoryKey)
      : [...currentExcluded, categoryKey];

    const remainingActive = WEEKLY_FRESH_CATEGORIES.filter(
      (cat) => !lockedCategories[cat.key] && !nextExcluded.includes(cat.key)
    ).length;

    if (remainingActive === 0) {
      const meta = getWeekMeta(weekNumber);
      showAlert(
        'En Az Bir Grup Gerekli',
        `${meta.label} için en az bir taze ürün grubu açık kalmalıdır.`
      );
      return;
    }

    setUpdatingWeek(true);
    try {
      await saveWeeklyPreference(user.id, weekNumber, nextExcluded);
      await regenerateWeekPlan(user.id, weekNumber, false);
      await loadCalendarData();
    } catch (err) {
      showAlert('Hata', err.message || 'Haftalık tercih güncellenemedi.');
    } finally {
      setUpdatingWeek(false);
    }
  };

  const handleRegenerateSelectedWeek = () => {
    const weekNumber = activeWeekFilter.weekNumber;
    if (!weekNumber) return;
    const meta = getWeekMeta(weekNumber);

    showAlert(
      `${meta.label} Menüsünü Yenile`,
      `Yalnızca ${meta.label} (${meta.dayRangeLabel}) menüsü yeniden oluşturulsun mu? Diğer haftalar değişmez.`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Yenile',
          onPress: async () => {
            setUpdatingWeek(true);
            try {
              await regenerateWeekPlan(user.id, weekNumber, true);
              await loadCalendarData();
            } catch (err) {
              showAlert('Hata', err.message);
            } finally {
              setUpdatingWeek(false);
            }
          },
        },
      ]
    );
  };

  const handleRegenerate = () => {
    showAlert(
      'Takvimi Yeniden Oluştur',
      `${householdSize} kişilik haneniz ve ${dietMeta.shortLabel} profilinize göre yeni bir 30 günlük takvim oluşturulsun mu?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Yeniden Oluştur',
          onPress: async () => {
            setRegenerating(true);
            try {
              await generateAndSave30DayPlan(user.id, true);
              await loadCalendarData();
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

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primaryDeep} />
        <Text style={styles.loadingText}>30 Günlük Takvim Hazırlanıyor...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={daysData}
        keyExtractor={(item) => String(item.dayNumber)}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Modern Zümrüt Gradient Özet Kartı */}
            <LinearGradient
              colors={COLORS.gradientHero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroTop}>
                <View style={styles.heroLeft}>
                  <Text style={styles.greeting}>Merhaba, {user?.full_name}</Text>
                  <Text style={styles.heroTitle}>30 Günlük Akıllı Takvim</Text>
                </View>

                <TouchableOpacity
                  onPress={handleRegenerate}
                  disabled={regenerating}
                  style={styles.refreshBtn}
                >
                  {regenerating ? (
                    <ActivityIndicator size="small" color={COLORS.textInverse} />
                  ) : (
                    <>
                      <Ionicons name="refresh" size={15} color={COLORS.textInverse} />
                      <Text style={styles.refreshText}>Yenile</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Hane & Beslenme Profili Rozetleri */}
              <View style={styles.profilePillsRow}>
                <View style={styles.glassPill}>
                  <Ionicons name="people" size={13} color={COLORS.primarySoft} />
                  <Text style={styles.glassPillText}>{householdSize} Kişilik Hane</Text>
                </View>
                <View style={styles.glassPill}>
                  <Ionicons name={dietMeta.icon} size={13} color={COLORS.primarySoft} />
                  <Text style={styles.glassPillText}>{dietMeta.shortLabel}</Text>
                </View>
              </View>

              {/* İstatistik Satırı */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{avgDailyKcal}</Text>
                  <Text style={styles.statLabel}>Ort. kcal/gün</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{activeMealsCount}</Text>
                  <Text style={styles.statLabel}>Aktif Yemek</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{allergens.length}</Text>
                  <Text style={styles.statLabel}>Alerjen Filtre</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Aktif Alerjen Şeridi */}
            {allergens.length > 0 ? (
              <View style={styles.allergenStrip}>
                <Ionicons name="shield-checkmark" size={15} color={COLORS.danger} />
                <Text style={styles.allergenStripText} numberOfLines={2}>
                  Hariç tutulan alerjenler: {allergens.join(', ')}
                </Text>
              </View>
            ) : null}

            {/* Haftalık Filtre Çubuğu */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.weekFilterRow}
            >
              {WEEK_FILTERS.map((wf) => {
                const active = selectedWeek === wf.key;
                const hasCustom =
                  wf.weekNumber && (weeklyPrefs[wf.weekNumber] || []).length > 0;
                return (
                  <TouchableOpacity
                    key={wf.key}
                    onPress={() => setSelectedWeek(wf.key)}
                    style={[styles.weekChip, active && styles.weekChipActive]}
                  >
                    <View style={styles.weekChipInner}>
                      <Text
                        style={[
                          styles.weekChipText,
                          active && styles.weekChipTextActive,
                        ]}
                      >
                        {wf.label}
                      </Text>
                      {hasCustom ? (
                        <View
                          style={[
                            styles.weekCustomDot,
                            active && styles.weekCustomDotActive,
                          ]}
                        />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Seçili Hafta İçin Taze Ürün Planlama & Market Kısayolu */}
            {activeWeekFilter.weekNumber ? (
              <WeeklyFreshPreferencesCard
                weekNumber={activeWeekFilter.weekNumber}
                excludedCategories={weeklyPrefs[activeWeekFilter.weekNumber] || []}
                lockedCategories={lockedCategories}
                updating={updatingWeek}
                onToggleCategory={handleToggleWeeklyCategory}
                onRegenerateWeek={handleRegenerateSelectedWeek}
                actionLabel={`${activeWeekFilter.weekNumber}. Hafta Market Listesini Gör`}
                onActionPress={() =>
                  navigation.navigate('FridgeTab', {
                    initialWeek: activeWeekFilter.weekNumber,
                  })
                }
              />
            ) : (
              <View style={styles.weeklyCycleBanner}>
                <Ionicons name="sparkles-outline" size={16} color={COLORS.primaryDeep} />
                <Text style={styles.weeklyCycleBannerText}>
                  Her hafta taze et, balık ve sebze dengeli dağıtılır. Belirli bir haftada (örn. 1. Hafta) taze ürün değiştirmek için yukarıdan o haftayı seçin.
                </Text>
              </View>
            )}

            {/* Bölüm Başlığı */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Günlük Menü & Kalori Kartları</Text>
              <Text style={styles.sectionHint}>Detay & tabak hesabı için dokun</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <DayCard
            dayNumber={item.dayNumber}
            meals={item.meals}
            onPress={() =>
              navigation.navigate('DayDetail', { dayNumber: item.dayNumber })
            }
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    fontFamily: FONTS.semiBold,
    marginTop: SPACING.md,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  gridRow: {
    gap: SPACING.md,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  heroLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  greeting: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: '#D1FAE5',
  },
  heroTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 21,
    color: COLORS.textInverse,
    letterSpacing: -0.3,
    marginTop: 2,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  refreshText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.textInverse,
  },
  profilePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  glassPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: COLORS.textInverse,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: RADIUS.md,
    paddingVertical: 11,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: FONTS.extraBold,
    fontSize: 17.5,
    color: COLORS.textInverse,
  },
  statLabel: {
    fontFamily: FONTS.medium,
    fontSize: 10.8,
    color: '#D1FAE5',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  allergenStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    marginBottom: SPACING.md,
  },
  allergenStripText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.danger,
  },
  weekFilterRow: {
    gap: 8,
    paddingBottom: SPACING.md,
  },
  weekChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  weekChipActive: {
    backgroundColor: COLORS.primaryForest,
    borderColor: COLORS.primaryForest,
  },
  weekChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  weekChipTextActive: {
    color: COLORS.textInverse,
  },
  weekChipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  weekCustomDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  weekCustomDotActive: {
    backgroundColor: COLORS.primarySoft,
  },
  weeklyCycleBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primaryTint,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.md,
  },
  weeklyCycleBannerText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 11.6,
    color: COLORS.primaryForest,
    lineHeight: 16.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 15.5,
    color: COLORS.textPrimary,
  },
  sectionHint: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
});
