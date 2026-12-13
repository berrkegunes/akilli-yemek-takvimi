/**
 * Alerjen Düzenleme Ekranı (screens/AllergenScreen.js)
 * Profil ekranından doğrudan alerjen listesini güncellemek için kullanılır.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import { ALLERGEN_OPTIONS } from '../utils/constants';
import { getUserAllergens, saveUserAllergens } from '../database/db';
import { generateAndSave30DayPlan } from '../utils/mealPlanner';
import AllergenChip from '../components/AllergenChip';
import CustomButton from '../components/CustomButton';

export default function AllergenScreen({ user, navigation }) {
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) return;
      const existing = await getUserAllergens(user.id);
      if (active) setSelected(existing);
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const toggleAllergen = (name) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSaveAndGenerate = async () => {
    setSaving(true);
    try {
      await saveUserAllergens(user.id, selected);
      const result = await generateAndSave30DayPlan(user.id, false);
      showAlert(
        'Alerjen Profiliniz Güncellendi',
        `Seçiminize uygun ${result.safeMealsCount} güvenli yemek üzerinden 30 günlük takviminiz yenilendi.`,
        [{ text: 'Tamam', onPress: () => navigation?.goBack() }]
      );
    } catch (err) {
      showAlert('Hata', err.message || 'Alerjenler kaydedilirken bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryBar}>
          <Ionicons
            name={selected.length > 0 ? 'warning' : 'checkmark-circle'}
            size={18}
            color={selected.length > 0 ? COLORS.danger : COLORS.primaryDeep}
          />
          <Text style={styles.summaryText}>
            {selected.length === 0
              ? 'Hiçbir alerjen seçilmedi (Tüm güvenli yemekler dahil)'
              : `${selected.length} alerjen hariç tutulacak: ${selected.join(', ')}`}
          </Text>
        </View>

        {ALLERGEN_OPTIONS.map((item) => (
          <AllergenChip
            key={item.name}
            item={item}
            selected={selected.includes(item.name)}
            onToggle={toggleAllergen}
          />
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <CustomButton
          title="Alerjenleri Güncelle ve Takvimi Yenile"
          icon="sparkles-outline"
          onPress={handleSaveAndGenerate}
          loading={saving}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  summaryText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12.8,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
});
