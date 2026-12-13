/**
 * Haftalık Market Listesi ve Sanal Buzdolabı Ekranı (screens/VirtualFridgeScreen.js)
 *
 * - Aylık tek bir liste yerine 1. Hafta (1-7. Gün), 2. Hafta (8-14. Gün),
 *   3. Hafta (15-21. Gün) ve 4. Hafta (22-30. Gün) şeklinde hafta hafta market listesi üretir.
 * - Her haftanın kendi alışveriş tikleri (shopping_checks.week_number) ve kendi ilerleme çubuğu vardır.
 * - Seçili hafta için taze ürün grupları (Balık, Beyaz Et, Kırmızı Et, Sebze) tek dokunuşla
 *   açılıp kapatılabilir; örn. 1. hafta balık hariç tutup 2-4. haftalarda balık planlanabilir.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import {
  SHELF_LIFE_GROUPS,
  WEEKS,
  WEEKLY_FRESH_CATEGORIES,
  getWeekMeta,
} from '../utils/constants';
import {
  clearAllShoppingChecks,
  getUserAllergens,
  getVirtualFridgeIngredients,
  getWeeklyPreferences,
  getWeeklyShoppingOverview,
  saveWeeklyPreference,
  toggleShoppingCheck,
} from '../database/db';
import { regenerateWeekPlan } from '../utils/mealPlanner';
import FridgeItemRow from '../components/FridgeItemRow';
import WeeklyFreshPreferencesCard from '../components/WeeklyFreshPreferencesCard';

export default function VirtualFridgeScreen({ user, route }) {
  const [selectedWeek, setSelectedWeek] = useState(
    route?.params?.initialWeek || 1
  );
  const [ingredients, setIngredients] = useState([]);
  const [weekOverview, setWeekOverview] = useState([]);
  const [weeklyPrefs, setWeeklyPrefs] = useState({ 1: [], 2: [], 3: [], 4: [] });
  const [allergens, setAllergens] = useState([]);
  const [filterMode, setFilterMode] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingWeek, setUpdatingWeek] = useState(false);

  const householdSize = user?.household_size || 1;
  const activeWeekMeta = getWeekMeta(selectedWeek);

  // CalendarScreen'den belirli bir haftaya yönlendirilirse o haftayı seç
  useEffect(() => {
    const incomingWeek = route?.params?.initialWeek;
    if (incomingWeek && incomingWeek >= 1 && incomingWeek <= 4) {
      setSelectedWeek(incomingWeek);
    }
  }, [route?.params?.initialWeek]);

  const loadFridge = useCallback(
    async (weekToLoad = selectedWeek) => {
      if (!user?.id) return;
      try {
        const [list, overview, prefs, userAllergens] = await Promise.all([
          getVirtualFridgeIngredients(user.id, weekToLoad),
          getWeeklyShoppingOverview(user.id),
          getWeeklyPreferences(user.id),
          getUserAllergens(user.id),
        ]);
        setIngredients(list);
        setWeekOverview(overview);
        setWeeklyPrefs(prefs);
        setAllergens(userAllergens);
      } catch (err) {
        showAlert('Hata', err.message || 'Haftalık market listesi yüklenemedi.');
      } finally {
        setLoading(false);
      }
    },
    [user?.id, selectedWeek]
  );

  useFocusEffect(
    useCallback(() => {
      loadFridge(selectedWeek);
    }, [loadFridge, selectedWeek])
  );

  const handleSelectWeek = (weekNum) => {
    if (weekNum === selectedWeek) return;
    setSelectedWeek(weekNum);
    setFilterMode('all');
  };

  // Kullanıcının alerjen veya Vejetaryen profili nedeniyle tüm ay kilitli kategoriler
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

  const currentExcluded = weeklyPrefs[selectedWeek] || [];

  const handleToggleWeeklyCategory = async (categoryKey) => {
    if (lockedCategories[categoryKey]) return;

    const isCurrentlyExcluded = currentExcluded.includes(categoryKey);
    const nextExcluded = isCurrentlyExcluded
      ? currentExcluded.filter((c) => c !== categoryKey)
      : [...currentExcluded, categoryKey];

    // En az 1 ana kategori açık kalmalı
    const remainingActiveCount = WEEKLY_FRESH_CATEGORIES.filter(
      (cat) => !lockedCategories[cat.key] && !nextExcluded.includes(cat.key)
    ).length;

    if (remainingActiveCount === 0) {
      showAlert(
        'En Az Bir Grup Gerekli',
        `${activeWeekMeta.label} için en az bir taze ürün grubu açık kalmalıdır.`
      );
      return;
    }

    setUpdatingWeek(true);
    try {
      await saveWeeklyPreference(user.id, selectedWeek, nextExcluded);
      await regenerateWeekPlan(user.id, selectedWeek, false);
      await loadFridge(selectedWeek);
    } catch (err) {
      showAlert('Hata', err.message || 'Haftalık tercih güncellenemedi.');
    } finally {
      setUpdatingWeek(false);
    }
  };

  const handleRegenerateSelectedWeek = () => {
    showAlert(
      `${activeWeekMeta.label} Menüsünü Yenile`,
      `Yalnızca ${activeWeekMeta.label} (${activeWeekMeta.dayRangeLabel}) menüsü ve market listesi taze tercihlerinize göre yenilensin mi? Diğer haftalar değişmez.`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Yenile',
          onPress: async () => {
            setUpdatingWeek(true);
            try {
              await regenerateWeekPlan(user.id, selectedWeek, true);
              await loadFridge(selectedWeek);
            } catch (err) {
              showAlert('Hata', err.message || 'Hafta yenilenemedi.');
            } finally {
              setUpdatingWeek(false);
            }
          },
        },
      ]
    );
  };

  const handleToggleItem = async (ingredientId, nextChecked) => {
    setIngredients((prev) =>
      prev.map((item) =>
        item.ingredient_id === ingredientId
          ? { ...item, is_checked: nextChecked ? 1 : 0 }
          : item
      )
    );
    setWeekOverview((prev) =>
      prev.map((w) =>
        w.weekNumber === selectedWeek
          ? {
              ...w,
              checkedCount: Math.max(
                0,
                Math.min(w.totalCount, w.checkedCount + (nextChecked ? 1 : -1))
              ),
            }
          : w
      )
    );
    await toggleShoppingCheck(user.id, ingredientId, nextChecked, selectedWeek);
  };

  const handleResetChecks = () => {
    showAlert(
      `${activeWeekMeta.label} Tiklerini Sıfırla`,
      `${activeWeekMeta.label} market listesinde alındı olarak işaretlediğiniz malzemelerin tikleri kaldırılsın mı? Diğer haftaların tikleri korunur.`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sıfırla',
          style: 'destructive',
          onPress: async () => {
            await clearAllShoppingChecks(user.id, selectedWeek);
            await loadFridge(selectedWeek);
          },
        },
      ]
    );
  };

  const totalCount = ingredients.length;
  const checkedCount = useMemo(
    () => ingredients.filter((i) => i.is_checked === 1).length,
    [ingredients]
  );
  const progressPercent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  const groupedSections = useMemo(() => {
    const filtered = ingredients.filter((item) => {
      if (filterMode === 'remaining') return item.is_checked === 0;
      if (filterMode === 'checked') return item.is_checked === 1;
      return true;
    });

    return SHELF_LIFE_GROUPS.map((group, index) => {
      const minDays = index === 0 ? 0 : SHELF_LIFE_GROUPS[index - 1].maxDays;
      const items = filtered.filter(
        (item) => item.shelf_life_days > minDays && item.shelf_life_days <= group.maxDays
      );
      return { ...group, items };
    });
  }, [ingredients, filterMode]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primaryDeep} />
        <Text style={styles.loadingText}>Haftalık Market Listesi Hazırlanıyor...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 4 Haftalık Market Sekmesi (1. Hafta - 4. Hafta) */}
        <View style={styles.weekSelectorGrid}>
          {WEEKS.map((w) => {
            const active = selectedWeek === w.weekNumber;
            const ov = weekOverview.find((o) => o.weekNumber === w.weekNumber);
            const isComplete = ov && ov.totalCount > 0 && ov.checkedCount === ov.totalCount;
            const hasExclusions = (weeklyPrefs[w.weekNumber] || []).length > 0;

            return (
              <TouchableOpacity
                key={w.key}
                activeOpacity={0.82}
                onPress={() => handleSelectWeek(w.weekNumber)}
                style={[styles.weekCard, active && styles.weekCardActive]}
              >
                <View style={styles.weekCardTop}>
                  <Text
                    style={[styles.weekCardTitle, active && styles.weekCardTitleActive]}
                    numberOfLines={1}
                  >
                    {w.label}
                  </Text>
                  {isComplete ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color={active ? COLORS.primarySoft : COLORS.primaryDeep}
                    />
                  ) : hasExclusions ? (
                    <View
                      style={[
                        styles.customDot,
                        active && styles.customDotActive,
                      ]}
                    />
                  ) : null}
                </View>

                <Text style={[styles.weekCardRange, active && styles.weekCardRangeActive]}>
                  {w.dayRangeLabel}
                </Text>

                {ov ? (
                  <View
                    style={[
                      styles.weekProgressPill,
                      active && styles.weekProgressPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.weekProgressText,
                        active && styles.weekProgressTextActive,
                      ]}
                    >
                      {ov.checkedCount}/{ov.totalCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Seçili Hafta Gradient İlerleme Kartı */}
        <LinearGradient
          colors={COLORS.gradientHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <View style={styles.pillRow}>
                <View style={styles.householdPill}>
                  <Ionicons name="people" size={12} color={COLORS.primarySoft} />
                  <Text style={styles.householdPillText}>
                    {householdSize} Kişilik Hane
                  </Text>
                </View>
                <View style={styles.householdPill}>
                  <Ionicons name="calendar-outline" size={12} color={COLORS.primarySoft} />
                  <Text style={styles.householdPillText}>
                    {activeWeekMeta.dayRangeLabel}
                  </Text>
                </View>
              </View>
              <Text style={styles.summaryTitle}>
                {activeWeekMeta.label} Market Listesi
              </Text>
              <Text style={styles.summarySub}>
                Haftalık taze alışveriş • İsrafı önleyen 7 günlük ölçekli liste
              </Text>
            </View>
            {checkedCount > 0 ? (
              <TouchableOpacity onPress={handleResetChecks} style={styles.resetBtn}>
                <Ionicons name="refresh-outline" size={15} color={COLORS.textInverse} />
                <Text style={styles.resetText}>Sıfırla</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {activeWeekMeta.label} İlerlemesi: {checkedCount} / {totalCount} malzeme
            </Text>
            <Text style={styles.progressPercent}>%{progressPercent}</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </LinearGradient>

        {/* Seçili Hafta İçin Taze Ürün / Kategori Tercihi Kartı */}
        <WeeklyFreshPreferencesCard
          weekNumber={selectedWeek}
          excludedCategories={currentExcluded}
          lockedCategories={lockedCategories}
          updating={updatingWeek}
          onToggleCategory={handleToggleWeeklyCategory}
          onRegenerateWeek={handleRegenerateSelectedWeek}
        />

        {/* Filtre Sekmeleri */}
        <View style={styles.filterRow}>
          {[
            { key: 'all', label: `Tümü (${totalCount})` },
            { key: 'remaining', label: `Alınacak (${totalCount - checkedCount})` },
            { key: 'checked', label: `Alınan (${checkedCount})` },
          ].map((tab) => {
            const active = filterMode === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setFilterMode(tab.key)}
                style={[styles.filterTab, active && styles.filterTabActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Seçili Haftanın Raf Ömrüne Göre 3 Aciliyet Grubu */}
        {totalCount === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="snow-outline" size={42} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>
              {activeWeekMeta.label} için aktif malzeme bulunamadı
            </Text>
            <Text style={styles.emptyDesc}>
              Bu haftadaki tüm öğünler kapalı görünüyor. Takvimden en az bir öğünü aktif hale getirin.
            </Text>
          </View>
        ) : (
          groupedSections.map((section) => {
            const colors = COLORS.shelfLife[section.key];
            if (section.items.length === 0) return null;
            const sectionChecked = section.items.filter((i) => i.is_checked === 1).length;

            return (
              <View key={section.key} style={styles.sectionBlock}>
                <View
                  style={[
                    styles.sectionBanner,
                    { backgroundColor: colors.bg, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.sectionIcon, { backgroundColor: colors.badge }]}>
                    <Ionicons name={section.icon} size={17} color={COLORS.textInverse} />
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {section.title}
                    </Text>
                    <Text style={styles.sectionSub}>{section.subtitle}</Text>
                  </View>
                  <View style={styles.countPill}>
                    <Text style={[styles.countPillText, { color: colors.text }]}>
                      {sectionChecked}/{section.items.length}
                    </Text>
                  </View>
                </View>

                {section.items.map((item) => (
                  <FridgeItemRow
                    key={`${selectedWeek}-${item.ingredient_id}`}
                    item={item}
                    groupColors={colors}
                    onToggle={handleToggleItem}
                  />
                ))}
              </View>
            );
          })
        )}
      </ScrollView>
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
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  weekSelectorGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  weekCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  weekCardActive: {
    backgroundColor: COLORS.primaryForest,
    borderColor: COLORS.primaryForest,
  },
  weekCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weekCardTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.2,
    color: COLORS.textPrimary,
  },
  weekCardTitleActive: {
    color: COLORS.textInverse,
  },
  customDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  customDotActive: {
    backgroundColor: COLORS.primarySoft,
  },
  weekCardRange: {
    fontFamily: FONTS.medium,
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: 6,
  },
  weekCardRangeActive: {
    color: '#D1FAE5',
  },
  weekProgressPill: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  weekProgressPillActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  weekProgressText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  weekProgressTextActive: {
    color: COLORS.textInverse,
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
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  householdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  householdPillText: {
    fontFamily: FONTS.bold,
    fontSize: 10.8,
    color: COLORS.textInverse,
  },
  summaryTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: COLORS.textInverse,
  },
  summarySub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: '#D1FAE5',
    marginTop: 2,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  resetText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: COLORS.textInverse,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: '#ECFDF5',
  },
  progressPercent: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    color: COLORS.textInverse,
  },
  progressTrack: {
    height: 9,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#A7F3D0',
    borderRadius: RADIUS.full,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.lg,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
  },
  filterTabActive: {
    backgroundColor: COLORS.primaryForest,
    borderColor: COLORS.primaryForest,
  },
  filterText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.textInverse,
  },
  sectionBlock: {
    marginBottom: SPACING.lg,
  },
  sectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  sectionHeaderText: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
  },
  sectionSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.2,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  countPill: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  countPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptyTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
});
