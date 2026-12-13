/**
 * Uygulama Genelinde Kullanılan Sabitler (utils/constants.js)
 * Alerjenler, yaşam tarzı/beslenme profilleri, kalori hedefleri,
 * porsiyon/tabak hesaplayıcı ve raf ömrü grupları.
 */

export const ALLERGEN_OPTIONS = [
  {
    name: 'Glüten',
    icon: 'nutrition-outline',
    description: 'Buğday, arpa, çavdar, makarna, ekmek, bulgur',
  },
  {
    name: 'Süt Ürünleri',
    icon: 'water-outline',
    description: 'Süt, peynir, yoğurt, tereyağı, krema',
  },
  {
    name: 'Yumurta',
    icon: 'ellipse-outline',
    description: 'Yumurta ve yumurta içeren hamur işleri',
  },
  {
    name: 'Kuruyemiş',
    icon: 'leaf-outline',
    description: 'Ceviz, fındık, badem, fıstık, susam/tahin',
  },
  {
    name: 'Deniz Ürünleri',
    icon: 'fish-outline',
    description: 'Balık (somon, levrek, hamsi, çipura, ton balığı)',
  },
  {
    name: 'Bakliyat',
    icon: 'grid-outline',
    description: 'Mercimek, nohut, kuru fasulye, barbunya',
  },
];

/**
 * Opsiyonel Yaşam Tarzı / Beslenme Profilleri
 * Kullanıcı onboarding sırasında seçebilir veya "Atla" diyerek standart profilde devam edebilir.
 */
export const DIET_PROFILES = [
  {
    key: 'standart',
    title: 'Standart & Dengeli',
    shortLabel: 'Standart',
    icon: 'leaf-outline',
    targetCalories: 2000,
    tag: 'Dengeli Türk Mutfağı',
    description: 'Tüm besin gruplarından haftalık dengeli klasik ev yemekleri.',
  },
  {
    key: 'sporcu',
    title: 'Sporcu (Yüksek Protein)',
    shortLabel: 'Sporcu',
    icon: 'barbell-outline',
    targetCalories: 2550,
    tag: 'Yüksek Protein',
    description: 'Tavuk, balık, kırmızı et, yumurta ve bakliyat ağırlıklı kas/performans odaklı menü.',
  },
  {
    key: 'diyet',
    title: 'Form & Hafif Beslenme',
    shortLabel: 'Form / Diyet',
    icon: 'flame-outline',
    targetCalories: 1650,
    tag: 'Düşük Kalori',
    description: 'Izgara proteinler, zeytinyağlı sebzeler ve hafif çorbalarla kalori kontrollü plan.',
  },
  {
    key: 'vejetaryen',
    title: 'Vejetaryen',
    shortLabel: 'Vejetaryen',
    icon: 'flower-outline',
    targetCalories: 1900,
    tag: 'Etsiz Menü',
    description: 'Kırmızı et, beyaz et ve balık hariç; sebze, bakliyat ve tahıl dengeli menü.',
  },
  {
    key: 'cocuklu_aile',
    title: 'Çocuklu Aile (Büyüme)',
    shortLabel: 'Çocuklu Aile',
    icon: 'happy-outline',
    targetCalories: 2150,
    tag: 'Aile Dostu',
    description: 'Çocukların severek tükettiği besleyici, kalsiyum ve protein zengini ev yemekleri.',
  },
  {
    key: 'dusuk_glisemik',
    title: 'Dengeli Şeker / Lifli',
    shortLabel: 'Düşük Glisemik',
    icon: 'heart-outline',
    targetCalories: 1850,
    tag: 'Yüksek Lif',
    description: 'Beyaz pirinç/makarna yerine kinoa, bulgur, sebze ve ızgara protein öncelikli plan.',
  },
];

export function getDietProfileMeta(key) {
  return DIET_PROFILES.find((p) => p.key === key) || DIET_PROFILES[0];
}

export const MEAL_TYPES = ['Kahvaltı', 'Öğle', 'Akşam'];

export const MEAL_TYPE_META = {
  'Kahvaltı': {
    title: 'Kahvaltı',
    subtitle: '08:00 - 10:00',
    icon: 'sunny-outline',
    color: '#D97706',
    bg: '#FFFBEB',
  },
  'Öğle': {
    title: 'Öğle Yemeği',
    subtitle: '12:30 - 14:00',
    icon: 'restaurant-outline',
    color: '#059669',
    bg: '#ECFDF5',
  },
  'Akşam': {
    title: 'Akşam Yemeği',
    subtitle: '18:30 - 20:30',
    icon: 'moon-outline',
    color: '#0284C7',
    bg: '#F0F9FF',
  },
};

export const CATEGORIES = [
  'Kahvaltılık',
  'Çorba',
  'Balık',
  'Beyaz Et',
  'Kırmızı Et',
  'Sebze',
  'Pilav/Makarna',
];

export const WEEKS = [
  {
    weekNumber: 1,
    key: 'w1',
    label: '1. Hafta',
    dayRangeLabel: '1-7. Gün',
    minDay: 1,
    maxDay: 7,
  },
  {
    weekNumber: 2,
    key: 'w2',
    label: '2. Hafta',
    dayRangeLabel: '8-14. Gün',
    minDay: 8,
    maxDay: 14,
  },
  {
    weekNumber: 3,
    key: 'w3',
    label: '3. Hafta',
    dayRangeLabel: '15-21. Gün',
    minDay: 15,
    maxDay: 21,
  },
  {
    weekNumber: 4,
    key: 'w4',
    label: '4. Hafta',
    dayRangeLabel: '22-30. Gün',
    minDay: 22,
    maxDay: 30,
  },
];

export function getWeekMeta(weekNumber) {
  return WEEKS.find((w) => w.weekNumber === Number(weekNumber)) || WEEKS[0];
}

export function getWeekForDay(dayNumber) {
  const day = Number(dayNumber) || 1;
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4;
}

export function getDayIndexInWeek(dayNumber) {
  const week = getWeekMeta(getWeekForDay(dayNumber));
  return Math.max(1, (Number(dayNumber) || 1) - week.minDay + 1);
}

/**
 * Haftalık bazda açılıp kapatılabilen taze ürün / ana yemek kategorileri.
 * Örn: Kullanıcı 1. haftada Balık istemeyip 2. ve 3. haftalarda Balık planlayabilir.
 */
export const WEEKLY_FRESH_CATEGORIES = [
  {
    key: 'Balık',
    label: 'Balık',
    icon: 'fish-outline',
    hint: 'Somon, levrek, hamsi, çipura',
  },
  {
    key: 'Beyaz Et',
    label: 'Beyaz Et',
    icon: 'nutrition-outline',
    hint: 'Tavuk ve hindi yemekleri',
  },
  {
    key: 'Kırmızı Et',
    label: 'Kırmızı Et',
    icon: 'flame-outline',
    hint: 'Köfte, kıyma, kuşbaşı',
  },
  {
    key: 'Sebze',
    label: 'Sebze',
    icon: 'leaf-outline',
    hint: 'Zeytinyağlı ve taze sebzeler',
  },
];

export const SHELF_LIFE_GROUPS = [
  {
    key: 'urgent',
    title: 'Hafta Başı Taze Alınacaklar (Acil)',
    subtitle: 'Raf ömrü 1-3 gün (Balık, tavuk, kıyma, mantar — haftanın ilk günleri için)',
    maxDays: 3,
    icon: 'alert-circle-outline',
  },
  {
    key: 'week1',
    title: 'Hafta İçi Taze Ürünler',
    subtitle: 'Raf ömrü 4-10 gün (Taze sebze, yeşillik, süt ürünleri)',
    maxDays: 10,
    icon: 'time-outline',
  },
  {
    key: 'longTerm',
    title: 'Kiler / Uzun Ömürlü Ürünler',
    subtitle: 'Raf ömrü 10+ gün (Bakliyat, pirinç, makarna, yağ — evde varsa atla)',
    maxDays: Infinity,
    icon: 'cube-outline',
  },
];

/**
 * Miktar ve birim formatlayıcı (örn: 1500 gram -> "1.5 kg" veya "450 g")
 */
export function formatIngredientAmount(amount, unit) {
  const rounded = Math.round(amount * 10) / 10;
  if (unit === 'gram' && rounded >= 1000) {
    const kg = Math.round((rounded / 1000) * 100) / 100;
    return `${kg} kg`;
  }
  if (unit === 'ml' && rounded >= 1000) {
    const lt = Math.round((rounded / 1000) * 100) / 100;
    return `${lt} L`;
  }
  const shortUnit = unit === 'gram' ? 'g' : unit;
  return `${rounded} ${shortUnit}`;
}

/**
 * Evde yaşayan kişi sayısına ve yemeğin standart tencere/pişirme verimine göre
 * "En fazla kaç tabak / kase çıkar?" hesabını ve ertesi güne kalma önerisini üretir.
 *
 * Örnek: Aile 3 kişi, Mercimek Çorbası tenceresinden en fazla 6 kase çıkar ->
 * "3 kişi × 2 kase veya 1'er kase bugün + 3 kase ertesi güne kalır."
 */
export function getServingInsight(meal, householdSize = 1) {
  const people = Math.max(1, Number(householdSize) || 1);
  const category = meal?.category || '';

  const unit =
    category === 'Çorba'
      ? 'kase'
      : category === 'Kahvaltılık' || category === 'Balık'
      ? 'porsiyon'
      : 'tabak';

  // Yemeğin veritabanındaki standart tencere/tepsi verimi
  const basePotYield = Number(meal?.pot_servings) || (category === 'Çorba' ? 6 : 4);

  // Eğer aile sayısı standart tencere veriminden büyükse malzemeler kişi sayısına göre
  // ölçeklendiği için tencere verimi de aileye uygun şekilde artar
  let maxServings = basePotYield;
  if (people > basePotYield) {
    maxServings = category === 'Çorba' || category === 'Sebze' ? people * 2 : people + 2;
  } else if (people >= 3 && category === 'Çorba' && maxServings < people * 2) {
    maxServings = people * 2;
  }

  const badgeText = `En fazla ${maxServings} ${unit} çıkar`;

  if (people === 1) {
    const extra = maxServings - 1;
    return {
      maxServings,
      unit,
      badgeText,
      tipText:
        extra > 0
          ? `1 kişi için ${extra} ${unit} ertesi güne saklanabilir`
          : `Tek kişilik taze porsiyon`,
    };
  }

  const perPerson = Math.floor(maxServings / people);
  const leftoverIfOneEach = maxServings - people;

  if (perPerson >= 2) {
    return {
      maxServings,
      unit,
      badgeText,
      tipText: `${people} kişilik aile: kişi başı ${perPerson} ${unit} veya 1'er ${unit} bugün + ${leftoverIfOneEach} ${unit} yarına kalır`,
    };
  }

  if (leftoverIfOneEach > 0) {
    return {
      maxServings,
      unit,
      badgeText,
      tipText: `${people} kişilik aile: herkes 1 ${unit} yerse ${leftoverIfOneEach} ${unit} ertesi güne kalır`,
    };
  }

  return {
    maxServings,
    unit,
    badgeText,
    tipText: `${people} kişilik aile için tam porsiyon`,
  };
}
