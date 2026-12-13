/**
 * Haftalık Taze Ürün Planlama Kartı (components/WeeklyFreshPreferencesCard.js)
 * Seçili hafta (1., 2., 3. veya 4. Hafta) için Balık, Beyaz Et, Kırmızı Et ve Sebze
 * gruplarını tek dokunuşla açıp kapatarak sadece o haftanın menüsünü ve market
 * listesini günceller.
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { WEEKLY_FRESH_CATEGORIES, getWeekMeta } from '../utils/constants';

export default function WeeklyFreshPreferencesCard({
  weekNumber,
  excludedCategories = [],
  lockedCategories = {},
  updating = false,
  onToggleCategory,
  onRegenerateWeek,
  actionLabel = null,
  onActionPress = null,
}) {
  const weekMeta = getWeekMeta(weekNumber);
  const excludedSet = new Set(excludedCategories);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={styles.iconBox}>
            <Ionicons name="basket-outline" size={16} color={COLORS.primaryDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {weekMeta.label} Taze Ürün Planı
            </Text>
            <Text style={styles.subtitle}>
              {weekMeta.dayRangeLabel} • İstemediğin ürünü sadece bu haftadan çıkar
            </Text>
          </View>
        </View>

        {updating ? (
          <ActivityIndicator size="small" color={COLORS.primaryDeep} />
        ) : onRegenerateWeek ? (
          <TouchableOpacity
            onPress={onRegenerateWeek}
            style={styles.refreshChip}
            activeOpacity={0.78}
          >
            <Ionicons name="refresh-outline" size={13} color={COLORS.primaryDark} />
            <Text style={styles.refreshChipText}>Yenile</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.chipsRow}>
        {WEEKLY_FRESH_CATEGORIES.map((cat) => {
          const lockReason = lockedCategories[cat.key];
          const isLocked = Boolean(lockReason);
          const isExcluded = isLocked || excludedSet.has(cat.key);
          const isEnabled = !isExcluded;

          return (
            <TouchableOpacity
              key={cat.key}
              activeOpacity={0.78}
              disabled={updating || isLocked}
              onPress={() => onToggleCategory && onToggleCategory(cat.key)}
              style={[
                styles.chip,
                isEnabled && styles.chipEnabled,
                isExcluded && !isLocked && styles.chipExcluded,
                isLocked && styles.chipLocked,
              ]}
            >
              <Ionicons
                name={
                  isLocked
                    ? 'lock-closed-outline'
                    : isEnabled
                    ? 'checkmark-circle'
                    : 'close-circle-outline'
                }
                size={15}
                color={
                  isLocked
                    ? COLORS.textMuted
                    : isEnabled
                    ? COLORS.primaryDeep
                    : COLORS.danger
                }
              />
              <Text
                style={[
                  styles.chipLabel,
                  isEnabled && styles.chipLabelEnabled,
                  isExcluded && !isLocked && styles.chipLabelExcluded,
                  isLocked && styles.chipLabelLocked,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.helperText}>
        {excludedCategories.length > 0
          ? `${weekMeta.label} menüsünde ve alışveriş listesinde hariç: ${excludedCategories.join(', ')}. Diğer haftalarda normal planlanır.`
          : `${weekMeta.label} için taze protein ve sebzeler hafta başına dengeli dağıtıldı.`}
      </Text>

      {actionLabel && onActionPress ? (
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={onActionPress}
          style={styles.footerAction}
        >
          <Ionicons name="cart-outline" size={15} color={COLORS.primaryDark} />
          <Text style={styles.footerActionText}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={14} color={COLORS.primaryDark} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: SPACING.sm + 2,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 9,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.8,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 11.2,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  refreshChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  refreshChipText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.primaryDark,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: SPACING.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipEnabled: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primarySoft,
  },
  chipExcluded: {
    backgroundColor: COLORS.dangerLight,
    borderColor: COLORS.dangerBorder,
  },
  chipLocked: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.borderLight,
    opacity: 0.72,
  },
  chipLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  chipLabelEnabled: {
    color: COLORS.primaryForest,
  },
  chipLabelExcluded: {
    color: COLORS.danger,
    textDecorationLine: 'line-through',
  },
  chipLabelLocked: {
    color: COLORS.textMuted,
  },
  helperText: {
    fontFamily: FONTS.regular,
    fontSize: 11.3,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  footerActionText: {
    fontFamily: FONTS.bold,
    fontSize: 12.2,
    color: COLORS.primaryDark,
  },
});
