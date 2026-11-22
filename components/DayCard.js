// components/DayCard.js
// 30 günlük takvim ekranında her bir günü temsil eden kart bileşeni

import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';

export default function DayCard({ dayNumber, meals, onPress }) {
  const activeMeals = meals.filter((m) => m.is_active === 1);

  // O günkü yemeklerin en kısa raf ömrüne göre etiket belirle
  const minShelf = activeMeals.reduce(
    (min, m) => Math.min(min, m.min_shelf_life || 30),
    999
  );

  let shelfBadge = { label: 'Uzun Ömürlü', bg: COLORS.infoLight, text: COLORS.info };
  if (minShelf <= 3) {
    shelfBadge = { label: 'Taze / Acil', bg: COLORS.dangerLight, text: COLORS.danger };
  } else if (minShelf <= 7) {
    shelfBadge = { label: 'Haftalık Taze', bg: COLORS.warningLight, text: '#B45309' };
  }

  const getMealSummary = (type) => {
    const slotItems = activeMeals.filter((m) => m.meal_type === type);
    if (slotItems.length === 0) return 'Öğün kapalı';
    return slotItems.map((m) => m.meal_name).join(' + ');
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <View style={styles.dayBadge}>
          <Text style={styles.dayBadgeText}>{dayNumber}. Gün</Text>
        </View>
        {activeMeals.length > 0 && (
          <View style={[styles.shelfPill, { backgroundColor: shelfBadge.bg }]}>
            <Text style={[styles.shelfPillText, { color: shelfBadge.text }]}>
              {shelfBadge.label}
            </Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
      </View>

      <View style={styles.row}>
        <Text style={styles.slotLabel}>Kahvaltı:</Text>
        <Text style={styles.slotValue} numberOfLines={1}>
          {getMealSummary('Kahvaltı')}
        </Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.slotLabel}>Öğle:</Text>
        <Text style={styles.slotValue} numberOfLines={1}>
          {getMealSummary('Öğle')}
        </Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.slotLabel}>Akşam:</Text>
        <Text style={styles.slotValue} numberOfLines={1}>
          {getMealSummary('Akşam')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dayBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dayBadgeText: {
    color: COLORS.primaryDark,
    fontWeight: '800',
    fontSize: 13,
  },
  shelfPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 'auto',
    marginRight: 8,
  },
  shelfPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  slotLabel: {
    width: 68,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  slotValue: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
});