// screens/DayDetailScreen.js
// Seçilen günün Kahvaltı, Öğle ve Akşam menülerini yönetme (Kapat/Aç, Değiştir, Ekle, Çıkar)

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, CATEGORY_COLORS, MEAL_TYPES } from '../utils/theme';
import {
  getDayMeals,
  toggleMealSlotActive,
  replacePlanMeal,
  addMealToPlanSlot,
  removePlanMealItem,
  getSafeMealsForUser,
} from '../database/db';
import MealSwapModal from '../components/MealSwapModal';

const MEAL_ICONS = {
  'Kahvaltı': 'sunny-outline',
  'Öğle': 'partly-sunny-outline',
  'Akşam': 'moon-outline',
};

export default function DayDetailScreen({ route, user }) {
  const { dayNumber } = route.params;
  const [dayMeals, setDayMeals] = useState([]);
  const [safeMeals, setSafeMeals] = useState([]);

  // Modal durumu (mode: 'swap' | 'add')
  const [modalConfig, setModalConfig] = useState({
    visible: false,
    mode: 'swap',
    planId: null,
    mealType: 'Öğle',
    title: '',
  });

  const loadDayData = async () => {
    const [meals, safe] = await Promise.all([
      getDayMeals(user.id, dayNumber),
      getSafeMealsForUser(user.id),
    ]);
    setDayMeals(meals);
    setSafeMeals(safe);
  };

  useEffect(() => {
    loadDayData();
  }, [dayNumber]);

  // Tüm öğünü tek tıkla kapat/aç (is_active = 0 veya 1)
  const handleToggleSlot = async (mealType, currentlyActive) => {
    await toggleMealSlotActive(user.id, dayNumber, mealType, !currentlyActive);
    await loadDayData();
  };

  // Tek bir yemeği menüden çıkar
  const handleRemoveItem = (item) => {
    Alert.alert(
      'Yemeği Çıkar',
      `"${item.meal_name}" yemeğini bu öğünden çıkarmak istiyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Çıkar',
          style: 'destructive',
          onPress: async () => {
            await removePlanMealItem(item.plan_id);
            await loadDayData();
          },
        },
      ]
    );
  };

  // Değiştir veya Yeni Ekle seçimi yapıldığında SQLite'a anında kaydet
  const handleModalSelect = async (selectedMeal) => {
    if (modalConfig.mode === 'swap' && modalConfig.planId) {
      await replacePlanMeal(modalConfig.planId, selectedMeal.id);
    } else if (modalConfig.mode === 'add') {
      await addMealToPlanSlot(
        user.id,
        dayNumber,
        modalConfig.mealType,
        selectedMeal.id
      );
    }
    setModalConfig((prev) => ({ ...prev, visible: false }));
    await loadDayData();
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Gün Bilgi Kartı */}
        <View style={styles.infoBanner}>
          <Ionicons name="calendar" size={22} color={COLORS.primaryDark} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.bannerTitle}>{dayNumber}. Gün Menü Yönetimi</Text>
            <Text style={styles.bannerSub}>
              Yapılan tüm değişiklikler Sanal Buzdolabı alışveriş listenize anında yansır.
            </Text>
          </View>
        </View>

        {/* Kahvaltı, Öğle ve Akşam Bölümleri */}
        {MEAL_TYPES.map((mealType) => {
          const slotItems = dayMeals.filter((m) => m.meal_type === mealType);
          const isSlotActive = slotItems.some((m) => m.is_active === 1);

          return (
            <View
              key={mealType}
              style={[styles.sectionCard, !isSlotActive && styles.sectionCardDisabled]}
            >
              {/* Öğün Başlığı ve Tek Tıkla Kapat/Aç Butonu */}
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons
                    name={MEAL_ICONS[mealType]}
                    size={22}
                    color={isSlotActive ? COLORS.primary : COLORS.textSecondary}
                  />
                  <Text style={styles.sectionTitle}>{mealType}</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.toggleBtn,
                    isSlotActive ? styles.toggleBtnDisable : styles.toggleBtnEnable,
                  ]}
                  onPress={() => handleToggleSlot(mealType, isSlotActive)}
                >
                  <Ionicons
                    name={isSlotActive ? 'trash-outline' : 'refresh-outline'}
                    size={15}
                    color={isSlotActive ? COLORS.danger : COLORS.primaryDark}
                  />
                  <Text
                    style={[
                      styles.toggleBtnText,
                      { color: isSlotActive ? COLORS.danger : COLORS.primaryDark },
                    ]}
                  >
                    {isSlotActive ? 'Öğünü Kapat' : 'Öğünü Aç'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Öğün Kapalıysa Bilgilendirme */}
              {!isSlotActive ? (
                <Text style={styles.disabledNotice}>
                  Bu öğün kapatıldı. Malzemeleri alışveriş listesinden otomatik düşüldü.
                </Text>
              ) : (
                <>
                  {/* Menüdeki Yemekler */}
                  {slotItems.map((item) => {
                    const catStyle = CATEGORY_COLORS[item.category] || {
                      bg: '#E2E8F0',
                      text: '#334155',
                    };
                    return (
                      <TouchableOpacity
                        key={item.plan_id}
                        style={styles.dishRow}
                        onPress={() =>
                          setModalConfig({
                            visible: true,
                            mode: 'swap',
                            planId: item.plan_id,
                            mealType,
                            title: `"${item.meal_name}" Yerine Seç`,
                          })
                        }
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.dishName}>{item.meal_name}</Text>
                          <View style={styles.dishMeta}>
                            <View style={[styles.catBadge, { backgroundColor: catStyle.bg }]}>
                              <Text style={[styles.catBadgeText, { color: catStyle.text }]}>
                                {item.category}
                              </Text>
                            </View>
                            <Text style={styles.shelfHint}>
                              Raf Ömrü: {item.min_shelf_life} gün
                            </Text>
                          </View>
                        </View>

                        {/* Değiştir ve Çıkar Butonları */}
                        <View style={styles.actionBtns}>
                          <TouchableOpacity
                            style={styles.swapBtn}
                            onPress={() =>
                              setModalConfig({
                                visible: true,
                                mode: 'swap',
                                planId: item.plan_id,
                                mealType,
                                title: `"${item.meal_name}" Yerine Seç`,
                              })
                            }
                          >
                            <Ionicons name="swap-horizontal" size={16} color={COLORS.info} />
                            <Text style={styles.swapText}>Değiştir</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.removeBtn}
                            onPress={() => handleRemoveItem(item)}
                          >
                            <Ionicons name="close-circle-outline" size={20} color={COLORS.danger} />
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Menüye Yeni Yemek Ekleme Butonu */}
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() =>
                      setModalConfig({
                        visible: true,
                        mode: 'add',
                        planId: null,
                        mealType,
                        title: `${mealType} Menüsüne Yemek Ekle`,
                      })
                    }
                  >
                    <Ionicons name="add" size={18} color={COLORS.primaryDark} />
                    <Text style={styles.addBtnText}>Menüye Yeni Yemek Ekle</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Yemek Değiştirme / Ekleme Modalı */}
      <MealSwapModal
        visible={modalConfig.visible}
        title={modalConfig.title}
        safeMeals={safeMeals}
        onSelect={handleModalSelect}
        onClose={() => setModalConfig((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  bannerSub: {
    fontSize: 12,
    color: '#065F46',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  sectionCardDisabled: {
    opacity: 0.72,
    backgroundColor: '#F1F5F9',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  toggleBtnDisable: {
    backgroundColor: COLORS.dangerLight,
  },
  toggleBtnEnable: {
    backgroundColor: COLORS.primaryLight,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  disabledNotice: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dishName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 5,
  },
  dishMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  shelfHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  swapText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.info,
  },
  removeBtn: {
    padding: 4,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 4,
    gap: 6,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
});