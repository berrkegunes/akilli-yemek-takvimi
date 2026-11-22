// screens/VirtualFridgeScreen.js
// Aktif 30 günlük takvimdeki tüm malzemeleri SQLite üzerinden toplayıp raf ömrüne göre gruplar

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import {
  getVirtualFridgeIngredients,
  toggleShoppingCheck,
  resetShoppingChecks,
} from '../database/db';

/**
 * Miktar ve birimi okunaklı Türkçe formata çevirir (örn: 1500 gram -> 1.5 kg veya 800 g).
 */
function formatAmount(amount, unit) {
  if (unit === 'gram') {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(2).replace(/\.00$/, '')} kg`;
    }
    return `${Math.round(amount)} g`;
  }
  if (unit === 'ml') {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(2).replace(/\.00$/, '')} L`;
    }
    return `${Math.round(amount)} ml`;
  }
  return `${Math.round(amount)} ${unit}`;
}

export default function VirtualFridgeScreen({ user }) {
  const [items, setItems] = useState([]);

  const loadIngredients = async () => {
    const rows = await getVirtualFridgeIngredients(user.id);
    setItems(rows);
  };

  // Sekmeye her geçildiğinde güncel takvim verisini çek
  useFocusEffect(
    useCallback(() => {
      loadIngredients();
    }, [user.id])
  );

  // Malzeme satın alındı tikini SQLite'a işle
  const handleToggleItem = async (item) => {
    const nextState = item.is_checked === 1 ? 0 : 1;
    // Anlık UI tepkisi için optimistic güncelleme
    setItems((prev) =>
      prev.map((row) =>
        row.ingredient_id === item.ingredient_id
          ? { ...row, is_checked: nextState }
          : row
      )
    );
    await toggleShoppingCheck(user.id, item.ingredient_id, nextState === 1);
  };

  const handleResetChecks = () => {
    Alert.alert(
      'İşaretleri Temizle',
      'Alışveriş listesindeki tüm tik işaretleri kaldırılsın mı?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Temizle',
          onPress: async () => {
            await resetShoppingChecks(user.id);
            await loadIngredients();
          },
        },
      ]
    );
  };

  // Malzemeleri raf ömrüne göre 4 mantıksal gruba ayır
  const sections = useMemo(() => {
    const urgent = items.filter((i) => i.shelf_life_days <= 3);
    const week1 = items.filter(
      (i) => i.shelf_life_days > 3 && i.shelf_life_days <= 7
    );
    const medium = items.filter(
      (i) => i.shelf_life_days > 7 && i.shelf_life_days <= 30
    );
    const dry = items.filter((i) => i.shelf_life_days > 30);

    return [
      {
        title: 'İlk 3 Gün Tüketilecekler / Acil',
        subtitle: 'Raf ömrü 1-3 gün (Balık, Tavuk, Kıyma)',
        color: COLORS.danger,
        bg: COLORS.dangerLight,
        data: urgent,
      },
      {
        title: '1. Hafta Alınacaklar / Taze Gıdalar',
        subtitle: 'Raf ömrü 4-7 gün (Sebze, Süt, Yoğurt)',
        color: '#B45309',
        bg: COLORS.warningLight,
        data: week1,
      },
      {
        title: 'Orta Ömürlü Dolap Ürünleri',
        subtitle: 'Raf ömrü 8-30 gün (Peynir, Yumurta, Patates, Salça)',
        color: COLORS.purple,
        bg: COLORS.purpleLight,
        data: medium,
      },
      {
        title: 'Uzun Ömürlü Kuru Gıdalar',
        subtitle: 'Raf ömrü 1 aydan uzun (Bakliyat, Pirinç, Makarna)',
        color: COLORS.info,
        bg: COLORS.infoLight,
        data: dry,
      },
    ].filter((sec) => sec.data.length > 0);
  }, [items]);

  const checkedCount = items.filter((i) => i.is_checked === 1).length;
  const progressPercent =
    items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Üst Başlık ve İlerleme Durumu */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Sanal Buzdolabı</Text>
          <Text style={styles.subtitle}>
            30 Günlük Aktif Menü Toplam Alışveriş Listesi
          </Text>
        </View>
        {checkedCount > 0 && (
          <TouchableOpacity style={styles.resetBtn} onPress={handleResetChecks}>
            <Ionicons name="refresh" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Alışveriş İlerleme Çubuğu */}
      <View style={styles.progressCard}>
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>
            Alınan Malzemeler: {checkedCount} / {items.length}
          </Text>
          <Text style={styles.progressPercent}>%{progressPercent}</Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
          />
        </View>
      </View>

      {/* Raf Ömrüne Göre Gruplanmış Malzeme Listesi */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.ingredient_id)}
        contentContainerStyle={styles.listContent}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Aktif yemek planında malzeme bulunamadı.
          </Text>
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: section.bg }]}>
            <Text style={[styles.sectionTitle, { color: section.color }]}>
              {section.title} ({section.data.length})
            </Text>
            <Text style={styles.sectionSub}>{section.subtitle}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const checked = item.is_checked === 1;
          return (
            <TouchableOpacity
              style={[styles.itemCard, checked && styles.itemCardChecked]}
              onPress={() => handleToggleItem(item)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, checked && styles.itemNameChecked]}>
                  {item.name}
                </Text>
                <Text style={styles.itemMeta}>
                  Raf Ömrü: {item.shelf_life_days} gün • İlk Kullanım: {item.earliest_day}. Gün
                </Text>
              </View>

              <View style={styles.amountPill}>
                <Text style={[styles.amountText, checked && styles.itemNameChecked]}>
                  {formatAmount(item.total_amount, item.unit)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  resetBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCard: {
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 99,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  sectionHeader: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: 13,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemCardChecked: {
    backgroundColor: '#F1F5F9',
    opacity: 0.72,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  itemMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amountPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginLeft: 8,
  },
  amountText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textSecondary,
  },
});