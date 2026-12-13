/**
 * Yenilikçi 30 Günlük Takvim Kartı (components/DayCard.js)
 * Gün numarası, raf ömrü rozeti, toplam günlük kalori (kcal) ve
 * aktif öğün göstergelerini modern kart tasarımında sunar.
 */

import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';

export default function DayCard({ dayNumber, meals, onPress }) {
  const activeMeals = meals.filter((m) => m.is_active === 1);
  const breakfastActive = activeMeals.some((m) => m.meal_type === 'Kahvaltı');
  const lunchActive = activeMeals.some((m) => m.meal_type === 'Öğle');
  const dinnerActive = activeMeals.some((m) => m.meal_type === 'Akşam');

  // Günlük toplam kalori (kişi başı)
  const totalCalories = activeMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);

  const mainDishes = activeMeals.filter(
    (m) => m.category !== 'Çorba' && m.category !== 'Pilav/Makarna' && m.category !== 'Kahvaltılık'
  );
  const previewDishes =
    mainDishes.length > 0 ? mainDishes.slice(0, 2) : activeMeals.slice(0, 2);

  const minShelf = activeMeals.reduce(
    (acc, m) => Math.min(acc, m.min_shelf_life_days || 30),
    999
  );

  let badgeText = 'Kiler / Kuru';
  let badgeColors = COLORS.shelfLife.longTerm;
  if (activeMeals.length === 0) {
    badgeText = 'Boş Gün';
    badgeColors = { bg: COLORS.surfaceAlt, text: COLORS.textMuted };
  } else if (minShelf <= 3) {
    badgeText = 'Acil Taze';
    badgeColors = COLORS.shelfLife.urgent;
  } else if (minShelf <= 10) {
    badgeText = 'Taze Ürün';
    badgeColors = COLORS.shelfLife.week1;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.84}
      onPress={onPress}
      style={styles.card}
    >
      {/* Üst Satır: Gün Numarası & Raf Ömrü */}
      <View style={styles.header}>
        <View style={styles.dayBadge}>
          <Text style={styles.dayNumber}>{dayNumber}</Text>
          <Text style={styles.dayLabel}>. Gün</Text>
        </View>

        <View style={[styles.shelfBadge, { backgroundColor: badgeColors.bg }]}>
          <Text style={[styles.shelfText, { color: badgeColors.text }]} numberOfLines={1}>
            {badgeText}
          </Text>
        </View>
      </View>

      {/* Günlük Kalori Şeridi */}
      <View style={styles.caloriePill}>
        <Ionicons name="flame" size={12} color={COLORS.accentDark} />
        <Text style={styles.calorieText}>{totalCalories} kcal</Text>
      </View>

      {/* Öne Çıkan Yemekler */}
      <View style={styles.previewArea}>
        {previewDishes.length === 0 ? (
          <Text style={styles.emptyText}>Aktif öğün yok</Text>
        ) : (
          previewDishes.map((dish) => {
            const catColor = COLORS.categories[dish.category] || {
              bg: COLORS.surfaceAlt,
              text: COLORS.textSecondary,
            };
            return (
              <View key={dish.plan_id} style={styles.dishRow}>
                <View style={[styles.catDot, { backgroundColor: catColor.text }]} />
                <Text style={styles.dishName} numberOfLines={1}>
                  {dish.meal_name}
                </Text>
              </View>
            );
          })
        )}
      </View>

      {/* Alt Satır: Öğün İndikatörleri */}
      <View style={styles.footer}>
        <View style={styles.slotPills}>
          {[
            { label: 'K', on: breakfastActive },
            { label: 'Ö', on: lunchActive },
            { label: 'A', on: dinnerActive },
          ].map((slot) => (
            <View
              key={slot.label}
              style={[styles.slotDot, slot.on ? styles.slotOn : styles.slotOff]}
            >
              <Text style={[styles.slotText, slot.on ? styles.slotTextOn : styles.slotTextOff]}>
                {slot.label}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.countWrap}>
          <Text style={styles.countText}>{activeMeals.length} yemek</Text>
          <Ionicons name="chevron-forward" size={13} color={COLORS.primaryDeep} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dayBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  dayNumber: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.primaryForest,
  },
  dayLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  shelfBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    maxWidth: '58%',
  },
  shelfText: {
    fontFamily: FONTS.bold,
    fontSize: 9.8,
  },
  caloriePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: 8,
  },
  calorieText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.accentDark,
  },
  previewArea: {
    minHeight: 40,
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  dishName: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  slotPills: {
    flexDirection: 'row',
    gap: 4,
  },
  slotDot: {
    width: 20,
    height: 20,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOn: {
    backgroundColor: COLORS.primaryDeep,
  },
  slotOff: {
    backgroundColor: COLORS.surfaceAlt,
  },
  slotText: {
    fontFamily: FONTS.bold,
    fontSize: 9.5,
  },
  slotTextOn: {
    color: COLORS.textInverse,
  },
  slotTextOff: {
    color: COLORS.textMuted,
  },
  countWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  countText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
