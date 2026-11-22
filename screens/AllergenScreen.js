// screens/AllergenScreen.js
// İlk kayıtta onboarding olarak açılır; ayrıca Profil/Ayarlar sekmesinden sonradan güncellenebilir

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ALLERGEN_LIST, COLORS } from '../utils/theme';
import AllergenChip from '../components/AllergenChip';
import { getUserAllergens, saveUserAllergens } from '../database/db';
import { generateMonthlyMealPlan } from '../utils/mealPlanner';

export default function AllergenScreen({
  user,
  isOnboarding = false,
  onCompleteOnboarding,
  onLogout,
}) {
  const [selectedAllergens, setSelectedAllergens] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAllergens();
  }, [user?.id]);

  const loadAllergens = async () => {
    if (!user?.id) return;
    const saved = await getUserAllergens(user.id);
    setSelectedAllergens(saved);
  };

  const toggleAllergen = (name) => {
    setSelectedAllergens((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveUserAllergens(user.id, selectedAllergens);
      // Alerjenler güncellendiğinde 30 günlük takvimi yeni kurallarla oluştur
      await generateMonthlyMealPlan(user.id);

      if (isOnboarding && onCompleteOnboarding) {
        onCompleteOnboarding();
      } else {
        Alert.alert(
          'Ayarlar Güncellendi',
          'Alerjen tercihleriniz kaydedildi ve 30 günlük yemek takviminiz güvenle yenilendi.'
        );
      }
    } catch (error) {
      Alert.alert('Hata', 'Alerjenler kaydedilirken bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerBox}>
          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.primaryDark} />
            <Text style={styles.badgeText}>
              {isOnboarding ? 'Adım 1 / 1 - Kişiselleştirme' : `Profil: ${user.full_name}`}
            </Text>
          </View>
          <Text style={styles.title}>Alerjen Tercihleri</Text>
          <Text style={styles.subtitle}>
            Aile bireylerinde alerji veya hassasiyet oluşturan besinleri seçin. Bu
            besinleri içeren yemekler 30 günlük takvimden tamamen çıkarılacaktır.
          </Text>
        </View>

        {/* Çoklu Seçim Alerjen Listesi */}
        <View style={styles.listContainer}>
          {ALLERGEN_LIST.map((item) => (
            <AllergenChip
              key={item.name}
              item={item}
              selected={selectedAllergens.includes(item.name)}
              onToggle={toggleAllergen}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="sparkles" size={20} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>
                {isOnboarding
                  ? 'Kaydet ve 30 Günlük Takvimi Oluştur'
                  : 'Değişiklikleri Kaydet ve Takvimi Yenile'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {!isOnboarding && onLogout && (
          <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
            <Text style={styles.logoutText}>Oturumu Kapat</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 20,
    paddingBottom: 36,
  },
  headerBox: {
    marginBottom: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 10,
  },
  badgeText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginTop: 6,
  },
  listContainer: {
    marginBottom: 16,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 54,
    gap: 8,
    elevation: 2,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.dangerLight,
    backgroundColor: '#FFF5F5',
    gap: 8,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});