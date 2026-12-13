/**
 * Modern Yemek Seçim / Değiştirme Modalı (components/MealPickerModal.js)
 * Alerjen filtresinden geçen güvenli yemekleri kalori, protein, raf ömrü ve
 * tencere verimi bilgileriyle birlikte sunar.
 */

import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '../utils/theme';
import { CATEGORIES, getServingInsight } from '../utils/constants';

export default function MealPickerModal({
  visible,
  title,
  subtitle,
  safeMeals = [],
  householdSize = 1,
  initialCategory = 'Tümü',
  currentMealId = null,
  onSelect,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  React.useEffect(() => {
    if (visible) {
      setSelectedCategory(initialCategory || 'Tümü');
      setSearch('');
    }
  }, [visible, initialCategory]);

  const filterCategories = ['Tümü', ...CATEGORIES];

  const filteredMeals = useMemo(() => {
    const query = search.trim().toLowerCase();
    return safeMeals.filter((meal) => {
      if (selectedCategory !== 'Tümü' && meal.category !== selectedCategory) {
        return false;
      }
      if (query && !meal.name.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [safeMeals, selectedCategory, search]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Üst Başlık */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Güvenlik Bilgi Bandı */}
        <View style={styles.safeBanner}>
          <Ionicons name="shield-checkmark" size={16} color={COLORS.primaryDeep} />
          <Text style={styles.safeBannerText}>
            Alerjen ve profilinize uygun {safeMeals.length} güvenli yemek listeleniyor.
          </Text>
        </View>

        {/* Arama Çubuğu */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Yemek adı ara (örn: Mercimek, Somon...)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Kategori Filtreleri */}
        <View style={styles.categoryWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {filterCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Yemek Listesi */}
        <FlatList
          data={filteredMeals}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="restaurant-outline" size={38} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Uygun yemek bulunamadı</Text>
              <Text style={styles.emptyDesc}>
                Farklı bir kategori veya arama kelimesi deneyebilirsiniz.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isCurrent = item.id === currentMealId;
            const catColors = COLORS.categories[item.category] || {
              bg: COLORS.surfaceAlt,
              text: COLORS.textSecondary,
            };
            const serving = getServingInsight(item, householdSize);

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onSelect(item)}
                style={[styles.mealRow, isCurrent && styles.mealRowCurrent]}
              >
                <View style={styles.mealInfo}>
                  <View style={styles.rowTop}>
                    <View style={[styles.badge, { backgroundColor: catColors.bg }]}>
                      <Text style={[styles.badgeText, { color: catColors.text }]}>
                        {item.category}
                      </Text>
                    </View>
                    <Text style={styles.kcalText}>{item.calories || 300} kcal</Text>
                    <Text style={styles.protText}>{item.protein_g || 12}g prot</Text>
                  </View>
                  <Text style={styles.mealName}>{item.name}</Text>
                  <Text style={styles.metaSub}>
                    {serving.badgeText} • Raf ömrü: {item.min_shelf_life_days} gün
                  </Text>
                </View>

                {isCurrent ? (
                  <View style={styles.currentTag}>
                    <Text style={styles.currentTagText}>Mevcut</Text>
                  </View>
                ) : (
                  <Ionicons name="add-circle" size={28} color={COLORS.primaryDeep} />
                )}
              </TouchableOpacity>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  headerLeft: {
    flex: 1,
    paddingRight: SPACING.md,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  safeBannerText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  categoryWrap: {
    marginTop: SPACING.md,
  },
  categoryList: {
    paddingHorizontal: SPACING.lg,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  catChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.textInverse,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 36,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.sm + 2,
  },
  mealRowCurrent: {
    borderColor: COLORS.primaryDeep,
    backgroundColor: COLORS.primaryLight,
  },
  mealInfo: {
    flex: 1,
    paddingRight: SPACING.md,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
  },
  kcalText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.accentDark,
  },
  protText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.primaryDeep,
  },
  mealName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  metaSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  currentTag: {
    backgroundColor: COLORS.primaryDeep,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  currentTagText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.textInverse,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptyDesc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
});
