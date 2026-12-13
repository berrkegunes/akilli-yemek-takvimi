/**
 * Modern Yemek Kartı (components/MealCard.js)
 * - Yemek kategorisi, raf ömrü, porsiyon kalorisi (kcal) ve protein (g) bilgisini gösterir.
 * - Evdeki kişi sayısına göre "En fazla kaç tabak / kase çıkabilir?" ve ertesi güne kalma
 *   önerisini (örn: 3 kişi -> 6 kase çorba -> kişi başı 2 kase veya yarına 3 kase) sunar.
 * - Malzemeleri kişi sayısına göre ölçeklenmiş şekilde açıp gösterir.
 */

import React, { useState } from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '../utils/theme';
import { formatIngredientAmount, getServingInsight } from '../utils/constants';
import { getMealIngredients } from '../database/db';

export default function MealCard({ item, householdSize = 1, onReplace, onRemove }) {
  const [expanded, setExpanded] = useState(false);
  const [ingredients, setIngredients] = useState(null);

  const catColors = COLORS.categories[item.category] || {
    bg: COLORS.surfaceAlt,
    text: COLORS.textSecondary,
  };

  const serving = getServingInsight(item, householdSize);

  const handleToggleIngredients = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !ingredients) {
      const list = await getMealIngredients(item.meal_id);
      setIngredients(list);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => onReplace(item)}
        style={styles.mainRow}
      >
        <View style={styles.left}>
          {/* Üst Etiketler: Kategori + Kalori + Protein */}
          <View style={styles.tagRow}>
            <View style={[styles.catBadge, { backgroundColor: catColors.bg }]}>
              <Text style={[styles.catText, { color: catColors.text }]}>
                {item.category}
              </Text>
            </View>

            <View style={styles.kcalBadge}>
              <Ionicons name="flame" size={11} color={COLORS.accentDark} />
              <Text style={styles.kcalText}>{item.calories || 300} kcal</Text>
            </View>

            {item.protein_g ? (
              <View style={styles.proteinBadge}>
                <Text style={styles.proteinText}>{item.protein_g}g prot</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.mealName}>{item.meal_name}</Text>

          {/* Raf Ömrü ve Hızlı Bilgi */}
          <View style={styles.metaLine}>
            <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.metaText}>
              Raf ömrü: {item.min_shelf_life_days} gün • Değiştirmek için dokun
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => onReplace(item)}
            style={styles.replaceBtn}
            accessibilityLabel="Değiştir"
          >
            <Ionicons name="swap-horizontal" size={15} color={COLORS.primaryDark} />
            <Text style={styles.replaceText}>Değiştir</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onRemove(item)}
            style={styles.removeBtn}
            accessibilityLabel="Çıkar"
          >
            <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Porsiyon / En Fazla Kaç Tabak Çıkar Bandı */}
      <View style={styles.servingBanner}>
        <View style={styles.servingTop}>
          <Ionicons name="restaurant-outline" size={13} color={COLORS.primaryDark} />
          <Text style={styles.servingBadgeText}>{serving.badgeText}</Text>
        </View>
        <Text style={styles.servingTipText}>{serving.tipText}</Text>
      </View>

      {/* Malzemeleri Gör / Gizle */}
      <TouchableOpacity
        onPress={handleToggleIngredients}
        style={styles.ingredientsToggle}
      >
        <Ionicons
          name={expanded ? 'chevron-up' : 'list-outline'}
          size={14}
          color={COLORS.textSecondary}
        />
        <Text style={styles.ingredientsToggleText}>
          {expanded
            ? 'Malzemeleri Gizle'
            : `Malzemeleri Gör (${householdSize} kişi için ölçekli)`}
        </Text>
      </TouchableOpacity>

      {expanded && ingredients ? (
        <View style={styles.ingredientsBox}>
          {ingredients.map((ing) => (
            <View key={ing.id} style={styles.ingredientItem}>
              <Text style={styles.ingredientName}>• {ing.name}</Text>
              <Text style={styles.ingredientMeta}>
                {formatIngredientAmount(ing.amount * householdSize, ing.unit)} ({ing.shelf_life_days}g ömür)
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  left: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 6,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  catText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
  },
  kcalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  kcalText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    color: COLORS.accentDark,
  },
  proteinBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  proteinText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    color: COLORS.primaryDark,
  },
  mealName: {
    fontFamily: FONTS.bold,
    fontSize: 15.5,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  replaceText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: COLORS.primaryDark,
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  servingBanner: {
    backgroundColor: '#F1FBF6',
    borderTopWidth: 1,
    borderTopColor: COLORS.primaryTint,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
  },
  servingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  servingBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.primaryForest,
  },
  servingTipText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  ingredientsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: COLORS.background,
  },
  ingredientsToggleText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.8,
    color: COLORS.textSecondary,
  },
  ingredientsBox: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  ingredientItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  ingredientName: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  ingredientMeta: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
});
