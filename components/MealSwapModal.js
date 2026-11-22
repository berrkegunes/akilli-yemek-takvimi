// components/MealSwapModal.js
// Alerjen filtresinden geçmiş yemekler arasından "Değiştir" veya "Yeni Yemek Ekle" modalı

import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, CATEGORY_COLORS } from '../utils/theme';

const CATEGORIES = [
  'Tümü',
  'Kahvaltılık',
  'Çorba',
  'Beyaz Et',
  'Kırmızı Et',
  'Balık',
  'Sebze',
  'Pilav/Makarna',
];

export default function MealSwapModal({
  visible,
  title,
  safeMeals,
  onSelect,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('Tümü');

  const filteredMeals = useMemo(() => {
    return safeMeals.filter((m) => {
      const matchCat = selectedCat === 'Tümü' || m.category === selectedCat;
      const matchText = m.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchCat && matchText;
    });
  }, [safeMeals, selectedCat, search]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Üst Başlık */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Arama Çubuğu */}
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Yemek ara..."
              placeholderTextColor={COLORS.textSecondary}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* Kategori Filtreleri */}
          <View style={styles.catWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {CATEGORIES.map((cat) => {
                const active = selectedCat === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setSelectedCat(cat)}
                  >
                    <Text style={[styles.catText, active && styles.catTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Güvenli Yemekler Listesi */}
          <FlatList
            data={filteredMeals}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingBottom: 24 }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                Alerjen filtrenize uygun yemek bulunamadı.
              </Text>
            }
            renderItem={({ item }) => {
              const catStyle = CATEGORY_COLORS[item.category] || {
                bg: '#E2E8F0',
                text: '#334155',
              };
              return (
                <TouchableOpacity
                  style={styles.mealItem}
                  onPress={() => {
                    onSelect(item);
                    setSearch('');
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mealName}>{item.name}</Text>
                    <View style={styles.metaRow}>
                      <View style={[styles.catBadge, { backgroundColor: catStyle.bg }]}>
                        <Text style={[styles.catBadgeText, { color: catStyle.text }]}>
                          {item.category}
                        </Text>
                      </View>
                      <Text style={styles.shelfText}>
                        Min. Raf Ömrü: {item.min_shelf_life} gün
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="add-circle" size={26} color={COLORS.primary} />
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '82%',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: COLORS.text,
    fontSize: 14,
  },
  catWrapper: {
    marginBottom: 12,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catTextActive: {
    color: '#FFFFFF',
  },
  mealItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mealName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  shelfText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});