/**
 * Modern Günlük Öğün Detay Ekranı (screens/DayDetailScreen.js)
 * - Günlük Kalori & Protein özet paneli (hedef kalori ilerleme çubuğuyla)
 * - Her öğün için alt kalori toplamı ve tek tıkla Kapat/Aç (is_active = 0/1)
 * - Her yemeğin altında hane kişi sayısına göre "En fazla kaç tabak/kase çıkar?" önerisi
 * - Alerjen & profil uyumlu Değiştir / Yeni Yemek Ekle / Çıkar aksiyonları
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import {
  getDietProfileMeta,
  getWeekForDay,
  MEAL_TYPES,
  MEAL_TYPE_META,
} from '../utils/constants';
import {
  addMealToPlan,
  getDayMeals,
  getSafeMealsForUser,
  removeMealFromPlan,
  replaceMealInPlan,
  toggleMealSlotActive,
} from '../database/db';
import MealCard from '../components/MealCard';
import MealPickerModal from '../components/MealPickerModal';

export default function DayDetailScreen({ user, route, navigation }) {
  const initialDay = route?.params?.dayNumber || 1;
  const [dayNumber, setDayNumber] = useState(initialDay);
  const [dayRows, setDayRows] = useState([]);
  const [safeMeals, setSafeMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  const householdSize = user?.household_size || 1;
  const dietMeta = getDietProfileMeta(user?.diet_profile);

  const [expandedSlots, setExpandedSlots] = useState({
    'Kahvaltı': true,
    'Öğle': true,
    'Akşam': true,
  });

  const [pickerState, setPickerState] = useState({
    visible: false,
    mode: 'replace',
    mealType: 'Öğle',
    planItem: null,
    initialCategory: 'Tümü',
  });

  const loadDayData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [mealsForDay, userSafeMeals] = await Promise.all([
        getDayMeals(user.id, dayNumber),
        getSafeMealsForUser(user.id),
      ]);
      setDayRows(mealsForDay);
      setSafeMeals(userSafeMeals);
    } catch (err) {
      showAlert('Hata', err.message || 'Günün öğünleri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, dayNumber]);

  useEffect(() => {
    setLoading(true);
    loadDayData();
  }, [loadDayData]);

  useEffect(() => {
    navigation?.setOptions({ title: `${dayNumber}. Gün Menüsü` });
  }, [dayNumber, navigation]);

  const groupedByMealType = useMemo(() => {
    const groups = { 'Kahvaltı': [], 'Öğle': [], 'Akşam': [] };
    for (const row of dayRows) {
      if (groups[row.meal_type]) {
        groups[row.meal_type].push(row);
      }
    }
    return groups;
  }, [dayRows]);

  // Günlük toplam kalori ve protein hesabı (aktif öğünler)
  const dailyNutrition = useMemo(() => {
    const active = dayRows.filter((r) => r.is_active === 1);
    const totalCalories = active.reduce((s, r) => s + (Number(r.calories) || 0), 0);
    const totalProtein = active.reduce((s, r) => s + (Number(r.protein_g) || 0), 0);
    const target = dietMeta.targetCalories || 2000;
    const ratio = Math.min(100, Math.round((totalCalories / target) * 100));
    return { totalCalories, totalProtein, target, ratio };
  }, [dayRows, dietMeta]);

  const handleToggleSlot = async (mealType) => {
    const allSlotRows = groupedByMealType[mealType] || [];
    const activeSlotRows = allSlotRows.filter((r) => r.is_active === 1);

    if (activeSlotRows.length > 0) {
      await toggleMealSlotActive(user.id, dayNumber, mealType, false);
      await loadDayData();
    } else if (allSlotRows.length > 0) {
      await toggleMealSlotActive(user.id, dayNumber, mealType, true);
      await loadDayData();
    } else {
      openAddModal(mealType);
    }
  };

  const openReplaceModal = (planItem) => {
    setPickerState({
      visible: true,
      mode: 'replace',
      mealType: planItem.meal_type,
      planItem,
      initialCategory: planItem.category || 'Tümü',
    });
  };

  const openAddModal = (mealType) => {
    setPickerState({
      visible: true,
      mode: 'add',
      mealType,
      planItem: null,
      initialCategory: mealType === 'Kahvaltı' ? 'Kahvaltılık' : 'Tümü',
    });
  };

  const handleSelectMealFromModal = async (selectedMeal) => {
    try {
      if (pickerState.mode === 'replace' && pickerState.planItem) {
        await replaceMealInPlan(pickerState.planItem.plan_id, selectedMeal.id);
      } else {
        await addMealToPlan(user.id, dayNumber, pickerState.mealType, selectedMeal.id);
      }
      setPickerState((prev) => ({ ...prev, visible: false }));
      await loadDayData();
    } catch (err) {
      showAlert('Hata', err.message || 'Değişiklik kaydedilemedi.');
    }
  };

  const handleRemoveSingleMeal = (planItem) => {
    showAlert(
      'Yemeği Çıkar',
      `"${planItem.meal_name}" yemeğini ${dayNumber}. günün ${planItem.meal_type} menüsünden çıkarmak istiyor musunuz?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkar',
          style: 'destructive',
          onPress: async () => {
            await removeMealFromPlan(planItem.plan_id);
            await loadDayData();
          },
        },
      ]
    );
  };

  const toggleExpand = (mealType) => {
    setExpandedSlots((prev) => ({ ...prev, [mealType]: !prev[mealType] }));
  };

  const weekNumber = getWeekForDay(dayNumber);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Gün Gezinme Çubuğu */}
      <View style={styles.dayNavigator}>
        <TouchableOpacity
          onPress={() => dayNumber > 1 && setDayNumber(dayNumber - 1)}
          disabled={dayNumber <= 1}
          style={[styles.navArrow, dayNumber <= 1 && styles.navArrowDisabled]}
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.primaryForest} />
        </TouchableOpacity>

        <View style={styles.navCenter}>
          <Text style={styles.navDayTitle}>{dayNumber}. Gün Menüsü</Text>
          <Text style={styles.navDaySub}>
            {weekNumber}. Hafta • {householdSize} Kişilik Hane • {dietMeta.shortLabel}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => dayNumber < 30 && setDayNumber(dayNumber + 1)}
          disabled={dayNumber >= 30}
          style={[styles.navArrow, dayNumber >= 30 && styles.navArrowDisabled]}
        >
          <Ionicons name="chevron-forward" size={20} color={COLORS.primaryForest} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primaryDeep} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Günlük Kalori ve Protein Özet Kartı */}
          <LinearGradient
            colors={COLORS.gradientHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.calorieCard}
          >
            <View style={styles.calorieTop}>
              <View>
                <Text style={styles.calorieLabel}>GÜNLÜK KALORİ HESABI (KİŞİ BAŞI)</Text>
                <View style={styles.calorieBigRow}>
                  <Text style={styles.calorieBig}>{dailyNutrition.totalCalories}</Text>
                  <Text style={styles.calorieTarget}>
                    / {dailyNutrition.target} kcal
                  </Text>
                </View>
              </View>

              <View style={styles.proteinPill}>
                <Ionicons name="barbell-outline" size={14} color={COLORS.primarySoft} />
                <Text style={styles.proteinPillText}>
                  {dailyNutrition.totalProtein}g protein
                </Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${dailyNutrition.ratio}%` }]}
              />
            </View>

            <Text style={styles.calorieFoot}>
              {householdSize > 1
                ? `${householdSize} kişilik aile için yemek kartlarında tencere/tabak verimleri otomatik gösteriliyor.`
                : 'Öğün eklediğinizde veya kapattığınızda günlük kalori anlık güncellenir.'}
            </Text>
          </LinearGradient>

          {/* Öğün Kartları (Kahvaltı, Öğle, Akşam) */}
          {MEAL_TYPES.map((mealType) => {
            const meta = MEAL_TYPE_META[mealType];
            const allRows = groupedByMealType[mealType] || [];
            const activeRows = allRows.filter((r) => r.is_active === 1);
            const isSlotEnabled = activeRows.length > 0;
            const isExpanded = expandedSlots[mealType];
            const slotCalories = activeRows.reduce(
              (s, r) => s + (Number(r.calories) || 0),
              0
            );

            return (
              <View key={mealType} style={styles.slotCard}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => toggleExpand(mealType)}
                  style={styles.slotHeader}
                >
                  <View style={[styles.slotIconBox, { backgroundColor: meta.bg }]}>
                    <Ionicons name={meta.icon} size={20} color={meta.color} />
                  </View>

                  <View style={styles.slotInfo}>
                    <View style={styles.slotTitleRow}>
                      <Text style={styles.slotTitle}>{meta.title}</Text>
                      {isSlotEnabled ? (
                        <View style={styles.slotKcalChip}>
                          <Text style={styles.slotKcalText}>{slotCalories} kcal</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.slotSubtitle}>
                      {isSlotEnabled
                        ? `${activeRows.length} yemek planlı • ${meta.subtitle}`
                        : 'Bu öğün kapatıldı / kalori ve alışverişten düşüldü'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleToggleSlot(mealType)}
                    style={[
                      styles.toggleBtn,
                      isSlotEnabled ? styles.toggleBtnOff : styles.toggleBtnOn,
                    ]}
                  >
                    <Ionicons
                      name={isSlotEnabled ? 'close-circle-outline' : 'checkmark-circle-outline'}
                      size={15}
                      color={isSlotEnabled ? COLORS.danger : COLORS.primaryDark}
                    />
                    <Text
                      style={[
                        styles.toggleBtnText,
                        { color: isSlotEnabled ? COLORS.danger : COLORS.primaryDark },
                      ]}
                    >
                      {isSlotEnabled ? 'Kapat' : 'Aç'}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>

                {isExpanded ? (
                  <View style={styles.slotBody}>
                    {!isSlotEnabled ? (
                      <View style={styles.disabledBox}>
                        <Ionicons name="ban-outline" size={18} color={COLORS.textMuted} />
                        <Text style={styles.disabledText}>
                          Bu öğün kapalı. Günlük kaloriden ve Sanal Buzdolabı alışveriş miktarından otomatik düşüldü.
                        </Text>
                      </View>
                    ) : (
                      <>
                        {activeRows.map((item) => (
                          <MealCard
                            key={item.plan_id}
                            item={item}
                            householdSize={householdSize}
                            onReplace={openReplaceModal}
                            onRemove={handleRemoveSingleMeal}
                          />
                        ))}

                        <TouchableOpacity
                          onPress={() => openAddModal(mealType)}
                          style={styles.addMealBtn}
                        >
                          <Ionicons
                            name="add-circle-outline"
                            size={18}
                            color={COLORS.primaryDeep}
                          />
                          <Text style={styles.addMealText}>
                            {meta.title} Menüsüne Yemek Ekle
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      )}

      <MealPickerModal
        visible={pickerState.visible}
        title={
          pickerState.mode === 'replace'
            ? 'Yemeği Değiştir'
            : `${MEAL_TYPE_META[pickerState.mealType]?.title || pickerState.mealType} İçin Yemek Ekle`
        }
        subtitle={
          pickerState.mode === 'replace' && pickerState.planItem
            ? `Mevcut yemek: ${pickerState.planItem.meal_name}`
            : `${dayNumber}. gün menüsüne eklenecek yemeği seçin`
        }
        safeMeals={safeMeals}
        householdSize={householdSize}
        initialCategory={pickerState.initialCategory}
        currentMealId={pickerState.planItem?.meal_id || null}
        onSelect={handleSelectMealFromModal}
        onClose={() => setPickerState((prev) => ({ ...prev, visible: false }))}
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
  },
  dayNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  navArrow: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrowDisabled: {
    opacity: 0.35,
  },
  navCenter: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: SPACING.sm,
  },
  navDayTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 16.5,
    color: COLORS.textPrimary,
  },
  navDaySub: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  calorieCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  calorieTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  calorieLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: COLORS.primarySoft,
  },
  calorieBigRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
    gap: 5,
  },
  calorieBig: {
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    color: COLORS.textInverse,
  },
  calorieTarget: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: '#D1FAE5',
  },
  proteinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  proteinPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: COLORS.textInverse,
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#A7F3D0',
    borderRadius: RADIUS.full,
  },
  calorieFoot: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: '#ECFDF5',
    lineHeight: 16,
  },
  slotCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  slotIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  slotInfo: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  slotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slotTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 15.5,
    color: COLORS.textPrimary,
  },
  slotKcalChip: {
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  slotKcalText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    color: COLORS.accentDark,
  },
  slotSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 11.8,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  toggleBtnOff: {
    backgroundColor: COLORS.dangerLight,
  },
  toggleBtnOn: {
    backgroundColor: COLORS.primaryLight,
  },
  toggleBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
  },
  slotBody: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: '#FAFDFB',
  },
  disabledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  disabledText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  addMealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primarySoft,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
  },
  addMealText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.primaryDark,
  },
});
