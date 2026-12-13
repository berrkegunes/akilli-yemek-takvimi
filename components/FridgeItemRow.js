/**
 * Modern Sanal Buzdolabı Malzeme Satırı (components/FridgeItemRow.js)
 */

import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '../utils/theme';
import { formatIngredientAmount, getDayIndexInWeek } from '../utils/constants';

export default function FridgeItemRow({ item, groupColors, onToggle }) {
  const checked = item.is_checked === 1;
  const dayInWeek = getDayIndexInWeek(item.first_used_day);

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={() => onToggle(item.ingredient_id, !checked)}
      style={[styles.row, checked && styles.rowChecked]}
    >
      <View
        style={[
          styles.checkbox,
          checked && { backgroundColor: COLORS.primaryDeep, borderColor: COLORS.primaryDeep },
        ]}
      >
        {checked ? (
          <Ionicons name="checkmark" size={15} color={COLORS.textInverse} />
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, checked && styles.nameChecked]}>
          {item.name}
        </Text>
        <Text style={styles.meta}>
          Bu hafta {item.usage_count} öğünde • İlk: {item.first_used_day}. Gün (Haftanın {dayInWeek}. günü)
          {item.household_size > 1 ? ` • ${item.household_size} kişi` : ''}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.amount, checked && styles.amountChecked]}>
          {formatIngredientAmount(item.total_amount, item.unit)}
        </Text>
        <View style={[styles.shelfPill, { backgroundColor: groupColors.bg }]}>
          <Text style={[styles.shelfText, { color: groupColors.text }]}>
            {item.shelf_life_days} gün ömür
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.sm,
  },
  rowChecked: {
    backgroundColor: COLORS.surfaceAlt,
    opacity: 0.72,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  info: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  name: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  nameChecked: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    color: COLORS.primaryForest,
    marginBottom: 4,
  },
  amountChecked: {
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  shelfPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: RADIUS.full,
  },
  shelfText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
});
