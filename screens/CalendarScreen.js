// screens/CalendarScreen.js
// 30 günlük yemek takvimini hafta bazlı filtrelerle ve kartlar halinde gösteren ana ekran

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { getUserMealPlan, getUserAllergens } from '../database/db';
import { generateMonthlyMealPlan } from '../utils/mealPlanner';
import DayCard from '../components/DayCard';

const WEEK_FILTERS = [
  { id: 0, label: 'Tümü (30 Gün)', min: 1, max: 30 },
  { id: 1, label: '1. Hafta (Taze)', min: 1, max: 7 },
  { id: 2, label: '2. Hafta', min: 8, max: 14 },
  { id: 3, label: '3. Hafta', min: 15, max: 21 },
  { id: 4, label: '4. Hafta (Kuru)', min: 22, max: 30 },
];

export default function CalendarScreen({ navigation, user }) {
  const [planRows, setPlanRows] = useState([]);
  const [allergens, setAllergens] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rows, userAllergens] = await Promise.all([
        getUserMealPlan(user.id),
        getUserAllergens(user.id),
      ]);

      // Kullanıcının henüz planı yoksa otomatik oluştur
      if (rows.length === 0) {
        await generateMonthlyMealPlan(user.id);
        const freshRows = await getUserMealPlan(user.id);
        setPlanRows(freshRows);
      } else {
        setPlanRows(rows);
      }
      setAllergens(userAllergens);
    } finally {
      setLoading(false);
    }
  };

  // Başka ekrandan (ör. Gün Detayı veya Alerjenler) geri dönüldüğünde anında güncelle
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user.id])
  );

  // Plan satırlarını 1..30 günlerine göre grupla
  const groupedDays = useMemo(() => {
    const map = {};
    for (let d = 1; d <= 30; d++) {
      map[d] = [];
    }
    planRows.forEach((row) => {
      if (map[row.day_number]) {
        map[row.day_number].push(row);
      }
    });

    const filter = WEEK_FILTERS[selectedWeek];
    const result = [];
    for (let d = filter.min; d <= filter.max; d++) {
      result.push({ dayNumber: d, meals: map[d] });
    }
    return result;
  }, [planRows, selectedWeek]);

  const handleRegenerate = () => {
    Alert.alert(
      'Takvimi Yeniden Oluştur',
      '30 günlük yemek takvimi alerjen ve raf ömrü kurallarına göre yeniden oluşturulsun mu?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, Yenile',
          onPress: async () => {
            setLoading(true);
            await generateMonthlyMealPlan(user.id);
            await loadData();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Üst Başlık */}
      <View style={styles.topHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Merhaba, {user.full_name}</Text>
          <Text style={styles.title}>30 Günlük Yemek Takvimi</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={handleRegenerate}>
          <Ionicons name="refresh" size={20} color={COLORS.primaryDark} />
        </TouchableOpacity>
      </View>

      {/* Aktif Alerjen Özeti */}
      {allergens.length > 0 && (
        <View style={styles.allergenBanner}>
          <Ionicons name="shield-checkmark" size={16} color={COLORS.danger} />
          <Text style={styles.allergenBannerText} numberOfLines={1}>
            Filtrelenen Alerjenler: {allergens.join(', ')}
          </Text>
        </View>
      )}

      {/* Hafta Seçim Sekmeleri */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={WEEK_FILTERS}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => {
            const active = selectedWeek === item.id;
            return (
              <TouchableOpacity
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedWeek(item.id)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* 30 Günlük Takvim Kartları */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Akıllı takvim hazırlanıyor...</Text>
        </View>
      ) : (
        <FlatList
          data={groupedDays}
          keyExtractor={(item) => String(item.dayNumber)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <DayCard
              dayNumber={item.dayNumber}
              meals={item.meals}
              onPress={() =>
                navigation.navigate('DayDetail', { dayNumber: item.dayNumber })
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
  },
  greeting: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  refreshBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allergenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    marginHorizontal: 18,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  allergenBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#991B1B',
  },
  filterContainer: {
    marginBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});