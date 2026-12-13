/**
 * 3 Adımlı Akıllı Kurulum (Onboarding) Ekranı (screens/OnboardingScreen.js)
 *
 * Adım 1: Evde Yaşayan Kişi Sayısı (Zorunlu — alışveriş miktarları ve tencere/tabak hesabını ölçekler)
 * Adım 2: Yaşam Tarzı & Beslenme Profili (OPSİYONEL — "Atla" diyerek geçilebilir;
 *         Sporcu, Form/Diyet, Vejetaryen, Çocuklu Aile, Düşük Glisemik, Standart)
 * Adım 3: Aile Alerjen Profili (Çoklu seçim — seçilen alerjenler %100 elenir)
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { showAlert } from '../utils/platformAlert';
import { ALLERGEN_OPTIONS, DIET_PROFILES } from '../utils/constants';
import {
  getUserAllergens,
  saveOnboardingProfile,
} from '../database/db';
import { generateAndSave30DayPlan } from '../utils/mealPlanner';
import AllergenChip from '../components/AllergenChip';
import CustomButton from '../components/CustomButton';

const QUICK_COUNTS = [1, 2, 3, 4, 5, 6];

export default function OnboardingScreen({
  user,
  isOnboarding = true,
  initialStep = 1,
  onComplete,
  navigation,
}) {
  const [step, setStep] = useState(initialStep); // 1 | 2 | 3
  const [householdSize, setHouseholdSize] = useState(user?.household_size || 2);
  const [dietProfile, setDietProfile] = useState(user?.diet_profile || 'standart');
  const [selectedAllergens, setSelectedAllergens] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) return;
      const existing = await getUserAllergens(user.id);
      if (active) setSelectedAllergens(existing);
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const toggleAllergen = (name) => {
    setSelectedAllergens((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  // Adım 2 opsiyonel: "Atla" tıklandığında standart profille Adım 3'e geç
  const handleSkipLifestyle = () => {
    setDietProfile('standart');
    setStep(3);
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const updatedUser = await saveOnboardingProfile(user.id, {
        householdSize,
        dietProfile,
        allergens: selectedAllergens,
      });

      const result = await generateAndSave30DayPlan(user.id, false);

      if (isOnboarding && onComplete) {
        onComplete(updatedUser);
      } else {
        if (onComplete) onComplete(updatedUser);
        showAlert(
          'Profiliniz Güncellendi',
          `${householdSize} kişilik haneniz için ${result.safeMealsCount} güvenli yemek üzerinden 30 günlük takvim yenilendi.`,
          [{ text: 'Tamam', onPress: () => navigation?.goBack() }]
        );
      }
    } catch (err) {
      showAlert('Hata', err.message || 'Tercihler kaydedilirken bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  };

  // Canlı örnek tencere verimi önizlemesi
  const exampleBowls = Math.max(6, householdSize * 2);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Üst Adım Çubuğu */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.navIconBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.primaryForest} />
          </TouchableOpacity>
        ) : !isOnboarding ? (
          <TouchableOpacity onPress={() => navigation?.goBack()} style={styles.navIconBtn}>
            <Ionicons name="close" size={20} color={COLORS.primaryForest} />
          </TouchableOpacity>
        ) : (
          <View style={styles.navPlaceholder} />
        )}

        {/* 3 Adımlı İlerleme Hapları */}
        <View style={styles.stepDots}>
          {[1, 2, 3].map((s) => (
            <View
              key={s}
              style={[
                styles.stepDot,
                s === step && styles.stepDotActive,
                s < step && styles.stepDotDone,
              ]}
            />
          ))}
        </View>

        {/* Adım 2'de "Atla" kısayolu */}
        {step === 2 ? (
          <TouchableOpacity onPress={handleSkipLifestyle} style={styles.skipChip}>
            <Text style={styles.skipChipText}>Atla</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.primaryDeep} />
          </TouchableOpacity>
        ) : (
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>{step}/3</Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ==================== ADIM 1: EVDE KİŞİ SAYISI ==================== */}
        {step === 1 ? (
          <View>
            <View style={styles.stepTag}>
              <Ionicons name="people" size={14} color={COLORS.primaryDeep} />
              <Text style={styles.stepTagText}>ADIM 1 • HANE BİLGİSİ</Text>
            </View>
            <Text style={styles.title}>Evde Kaç Kişi Yaşıyor?</Text>
            <Text style={styles.subtitle}>
              Malzeme miktarlarını ve her yemekten en fazla kaç tabak/kase çıkabileceğini hane sayınıza göre akıllıca hesaplayalım.
            </Text>

            {/* Büyük Modern Stepper Kartı */}
            <LinearGradient
              colors={COLORS.gradientHero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.counterHero}
            >
              <Text style={styles.counterCaption}>HANE KİŞİ SAYISI</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  onPress={() => setHouseholdSize(Math.max(1, householdSize - 1))}
                  style={styles.stepperBtn}
                >
                  <Ionicons name="remove" size={26} color={COLORS.primaryForest} />
                </TouchableOpacity>

                <View style={styles.counterCenter}>
                  <Text style={styles.counterNumber}>{householdSize}</Text>
                  <Text style={styles.counterUnit}>Kişi</Text>
                </View>

                <TouchableOpacity
                  onPress={() => setHouseholdSize(Math.min(12, householdSize + 1))}
                  style={styles.stepperBtn}
                >
                  <Ionicons name="add" size={26} color={COLORS.primaryForest} />
                </TouchableOpacity>
              </View>

              {/* Hızlı Seçim Hapları */}
              <View style={styles.quickRow}>
                {QUICK_COUNTS.map((num) => {
                  const active = householdSize === num;
                  return (
                    <TouchableOpacity
                      key={num}
                      onPress={() => setHouseholdSize(num)}
                      style={[styles.quickChip, active && styles.quickChipActive]}
                    >
                      <Text style={[styles.quickText, active && styles.quickTextActive]}>
                        {num === 6 ? '6+' : num}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </LinearGradient>

            {/* Canlı Porsiyon / Tabak Hesabı Önizleme Kartı */}
            <View style={styles.insightCard}>
              <View style={styles.insightIcon}>
                <Ionicons name="sparkles" size={20} color={COLORS.primaryDeep} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.insightTitle}>Akıllı Tabak & Alışveriş Ölçekleme</Text>
                <Text style={styles.insightText}>
                  {householdSize === 1
                    ? '1 kişilik plan: Alışveriş listeniz tek kişi için hesaplanır, tencere yemeklerinde ertesi güne kalacak porsiyonlar belirtilir.'
                    : `${householdSize} kişilik aile: Örneğin 1 tencere çorbadan en fazla ${exampleBowls} kase çıkar — herkes 2'şer kase içebilir veya 1'er kase içip kalanını ertesi akşama saklayabilirsiniz.`}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* ==================== ADIM 2: BESLENME / SPOR PROFİLİ (OPSİYONEL) ==================== */}
        {step === 2 ? (
          <View>
            <View style={styles.stepTag}>
              <Ionicons name="barbell-outline" size={14} color={COLORS.primaryDeep} />
              <Text style={styles.stepTagText}>ADIM 2 • İSTEĞE BAĞLI</Text>
            </View>
            <Text style={styles.title}>Beslenme Tarzınız Nedir?</Text>
            <Text style={styles.subtitle}>
              Sporcu, diyet, vejetaryen veya aile odaklı bir hedefiniz varsa seçin; yemekleri ve günlük kalori hedefinizi ona göre uyarlayalım. İsterseniz{' '}
              <Text style={styles.boldInline}>Atla</Text> diyerek standart menüyle devam edebilirsiniz.
            </Text>

            <View style={styles.profileList}>
              {DIET_PROFILES.map((prof) => {
                const selected = dietProfile === prof.key;
                return (
                  <TouchableOpacity
                    key={prof.key}
                    activeOpacity={0.82}
                    onPress={() => setDietProfile(prof.key)}
                    style={[styles.profileCard, selected && styles.profileCardSelected]}
                  >
                    <View
                      style={[
                        styles.profileIconBox,
                        selected && styles.profileIconBoxSelected,
                      ]}
                    >
                      <Ionicons
                        name={prof.icon}
                        size={22}
                        color={selected ? COLORS.textInverse : COLORS.primaryDeep}
                      />
                    </View>

                    <View style={styles.profileInfo}>
                      <View style={styles.profileTopRow}>
                        <Text style={[styles.profileTitle, selected && styles.profileTitleSelected]}>
                          {prof.title}
                        </Text>
                      </View>
                      <Text style={styles.profileDesc}>{prof.description}</Text>
                      <View style={styles.profileBadges}>
                        <View style={styles.kcalTargetPill}>
                          <Ionicons name="flame" size={11} color={COLORS.accentDark} />
                          <Text style={styles.kcalTargetText}>
                            ~{prof.targetCalories} kcal/gün
                          </Text>
                        </View>
                        <View style={styles.tagPill}>
                          <Text style={styles.tagPillText}>{prof.tag}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* ==================== ADIM 3: ALERJEN FORMU ==================== */}
        {step === 3 ? (
          <View>
            <View style={styles.stepTag}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.primaryDeep} />
              <Text style={styles.stepTagText}>ADIM 3 • ALERJEN KORUMASI</Text>
            </View>
            <Text style={styles.title}>Ailenizde Besin Alerjisi Var mı?</Text>
            <Text style={styles.subtitle}>
              Seçtiğiniz alerjenleri içeren tüm yemekler 30 günlük takvimden ve yemek değiştirme önerilerinden tamamen elenir.
            </Text>

            <View style={styles.summaryBar}>
              <Ionicons
                name={selectedAllergens.length > 0 ? 'warning' : 'checkmark-circle'}
                size={18}
                color={selectedAllergens.length > 0 ? COLORS.danger : COLORS.primaryDeep}
              />
              <Text style={styles.summaryText}>
                {selectedAllergens.length === 0
                  ? 'Alerjen seçilmedi (Tüm güvenli yemekler dahil edilecek)'
                  : `${selectedAllergens.length} alerjen hariç tutulacak: ${selectedAllergens.join(', ')}`}
              </Text>
            </View>

            {ALLERGEN_OPTIONS.map((item) => (
              <AllergenChip
                key={item.name}
                item={item}
                selected={selectedAllergens.includes(item.name)}
                onToggle={toggleAllergen}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Sabit Alt Aksiyon Çubuğu */}
      <View style={styles.footer}>
        {step === 1 ? (
          <CustomButton
            title="Devam Et"
            icon="arrow-forward"
            onPress={() => setStep(2)}
          />
        ) : step === 2 ? (
          <View style={styles.footerRow}>
            <CustomButton
              title="Atla"
              variant="outline"
              onPress={handleSkipLifestyle}
              style={{ flex: 0.42 }}
            />
            <CustomButton
              title="Seçimle Devam Et"
              icon="arrow-forward"
              onPress={() => setStep(3)}
              style={{ flex: 0.58 }}
            />
          </View>
        ) : (
          <CustomButton
            title={
              isOnboarding
                ? '30 Günlük Akıllı Takvimimi Oluştur'
                : 'Tercihleri Kaydet ve Takvimi Yenile'
            }
            icon="sparkles-outline"
            onPress={handleFinish}
            loading={saving}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPlaceholder: {
    width: 40,
  },
  stepDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepDot: {
    width: 10,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  stepDotDone: {
    backgroundColor: COLORS.primarySoft,
    width: 18,
  },
  stepDotActive: {
    backgroundColor: COLORS.primaryDeep,
    width: 30,
  },
  stepBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  stepBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  skipChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  skipChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: COLORS.primaryDeep,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  stepTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.md,
  },
  stepTagText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.primaryDark,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 25,
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13.8,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: SPACING.xl,
  },
  boldInline: {
    fontFamily: FONTS.bold,
    color: COLORS.primaryDark,
  },
  counterHero: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    ...SHADOWS.lg,
  },
  counterCaption: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: COLORS.primarySoft,
    marginBottom: SPACING.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '86%',
    marginBottom: SPACING.xl,
  },
  stepperBtn: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  counterCenter: {
    alignItems: 'center',
  },
  counterNumber: {
    fontFamily: FONTS.extraBold,
    fontSize: 52,
    color: COLORS.textInverse,
    lineHeight: 58,
  },
  counterUnit: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    color: '#D1FAE5',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    width: 42,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipActive: {
    backgroundColor: COLORS.surface,
  },
  quickText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.textInverse,
  },
  quickTextActive: {
    color: COLORS.primaryForest,
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  insightIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  insightText: {
    fontFamily: FONTS.regular,
    fontSize: 12.8,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  profileList: {
    gap: SPACING.sm + 2,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  profileCardSelected: {
    borderColor: COLORS.primaryDeep,
    backgroundColor: COLORS.primaryLight,
  },
  profileIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  profileIconBoxSelected: {
    backgroundColor: COLORS.primaryDeep,
  },
  profileInfo: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  profileTitleSelected: {
    color: COLORS.primaryForest,
  },
  profileDesc: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  profileBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
  kcalTargetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  kcalTargetText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    color: COLORS.accentDark,
  },
  tagPill: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  tagPillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    color: COLORS.textSecondary,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  radioSelected: {
    borderColor: COLORS.primaryDeep,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.primaryDeep,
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
    marginBottom: SPACING.md,
  },
  summaryText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  footerRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
});
