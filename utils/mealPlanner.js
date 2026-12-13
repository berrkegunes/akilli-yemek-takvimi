/**
 * Akıllı 30 Günlük Haftalık Döngülü Yemek Takvimi Algoritması (utils/mealPlanner.js)
 *
 * Algoritma 5 temel kriteri birlikte optimize eder:
 * 1. Alerjen Güvenliği: Kullanıcının alerjen listesiyle kesişen yemekler %100 elenir.
 * 2. Yaşam Tarzı / Beslenme Profili Uyumu (Opsiyonel):
 *    Sporcu (yüksek protein), Form/Diyet (düşük kalori), Vejetaryen, Çocuklu Aile,
 *    Düşük Glisemik veya Standart profil tercihine göre yemek puanları uyarlanır.
 * 3. Haftalık Taze Ürün Tercihleri (weekly_preferences):
 *    Kullanıcı 1., 2., 3. ve 4. hafta için ayrı ayrı Balık / Beyaz Et / Kırmızı Et / Sebze
 *    açıp kapatabilir (örn. 1. hafta balık hariç, 2-4. haftalarda balık dahil).
 * 4. Her Haftada Dengeli Beslenme (İlk haftalarda et bitip son haftalarda kuru gıdaya kalmaz):
 *    1., 2., 3. ve 4. haftaların tamamında taze et/balık/tavuk, taze sebze ve kiler yemekleri
 *    dengeli biçimde dağıtılır.
 * 5. Haftalık Market Döngüsüne Göre Raf Ömrü Önceliklendirmesi (Haftalık FEFO):
 *    Her haftanın kendi alışveriş döngüsü vardır:
 *    - Haftanın 1-2. günleri: En kısa raf ömürlü taze ürünler (1-3 gün: balık, tavuk, kıyma, mantar)
 *    - Haftanın 3-5. günleri: Orta raf ömürlü taze sebze, yeşillik ve süt ürünleri (4-10 gün)
 *    - Haftanın 6-7+ günleri: Uzun raf ömürlü ve kiler dostu yemekler (bir sonraki haftalık alışverişe kadar)
 */

import {
  getSafeMealsForUser,
  getUserById,
  getUserMealPlan,
  getWeeklyPreferences,
  saveMealPlanForUser,
  saveWeekMealPlanForUser,
} from '../database/db';
import { getDayIndexInWeek, getWeekForDay, getWeekMeta, WEEKS } from './constants';

/**
 * Haftanın kaçıncı günü olduğuna göre (haftalık market döngüsü içinde) raf ömrü puanı hesaplar.
 * Böylece 1., 2., 3. ve 4. haftaların HER BİRİNDE hafta başında taze et/balık/sebze tüketilir,
 * hafta sonuna doğru uzun ömürlü yemeklere geçilir.
 */
function calculateShelfLifeScore(meal, dayNumber) {
  const shelfLife = meal.min_shelf_life_days ?? 14;
  const dayInWeek = getDayIndexInWeek(dayNumber); // 1..7 (4. haftada 1..9)

  // Haftanın 1-2. günleri: Haftalık market alışverişinden hemen sonra en taze/hassas ürünler
  if (dayInWeek <= 2) {
    if (shelfLife <= 2) return 55;
    if (shelfLife <= 3) return 45;
    if (shelfLife <= 5) return 28;
    if (shelfLife <= 7) return 14;
    if (shelfLife <= 14) return 4;
    return -10;
  }

  // Haftanın 3-4. günleri: Kısa-orta raf ömürlü taze et, tavuk ve sebzeler
  if (dayInWeek <= 4) {
    if (shelfLife <= 3) return 36;
    if (shelfLife <= 5) return 38;
    if (shelfLife <= 7) return 28;
    if (shelfLife <= 14) return 14;
    return -4;
  }

  // Haftanın 5. günü: Dengeli orta raf ömürlü geçiş
  if (dayInWeek === 5) {
    if (shelfLife >= 4 && shelfLife <= 14) return 28;
    if (shelfLife <= 3) return 18;
    if (shelfLife <= 30) return 14;
    return 6;
  }

  // Haftanın 6-7. (ve 4. haftada 8-9.) günleri: Sonraki haftalık alışverişe kadar dayanıklı ürünler
  if (shelfLife >= 18) return 36;
  if (shelfLife >= 10) return 26;
  if (shelfLife >= 6) return 14;
  if (shelfLife <= 3) return -14;
  return 2;
}

/**
 * Kullanıcının opsiyonel yaşam tarzı / beslenme profiline göre ek uygunluk puanı verir.
 */
function calculateDietProfileScore(meal, dietProfile) {
  if (!dietProfile || dietProfile === 'standart') return 0;

  const tags = meal.dietTagList || [];
  let bonus = tags.includes(dietProfile) ? 26 : 0;

  if (dietProfile === 'sporcu') {
    if (meal.protein_g >= 35) bonus += 24;
    else if (meal.protein_g >= 20) bonus += 14;
    else if (meal.protein_g < 8) bonus -= 8;
  } else if (dietProfile === 'diyet') {
    if (meal.calories <= 260) bonus += 20;
    else if (meal.calories <= 360) bonus += 10;
    else if (meal.calories >= 450) bonus -= 18;
  } else if (dietProfile === 'dusuk_glisemik') {
    if (meal.name.toLowerCase().includes('pirinç') || meal.name.toLowerCase().includes('makarna')) {
      bonus -= 18;
    }
    if (meal.name.toLowerCase().includes('kinoa') || meal.name.toLowerCase().includes('bulgur')) {
      bonus += 18;
    }
  } else if (dietProfile === 'cocuklu_aile') {
    if (meal.calories >= 280 && meal.protein_g >= 12) bonus += 10;
  }

  return bonus;
}

/**
 * Haftalık hariç tutulan kategorilere göre o haftanın güvenli yemek havuzunu filtreler.
 * Örneğin 1. haftada 'Balık' hariç tutulduysa 1. haftada hiçbir balık yemeği önerilmez;
 * 'Beyaz Et' hariç tutulduysa Tavuk Suyu Çorbası dahil tavuk/hindi yemekleri elenir.
 */
export function filterMealsForWeek(safeMeals, excludedCategories = []) {
  if (!excludedCategories || excludedCategories.length === 0) {
    return safeMeals;
  }

  const excludedSet = new Set(excludedCategories);

  return safeMeals.filter((meal) => {
    if (excludedSet.has(meal.category)) {
      return false;
    }

    const lowerName = (meal.name || '').toLowerCase();

    if (
      excludedSet.has('Balık') &&
      (meal.allergenList || []).some((a) => a.toLowerCase() === 'deniz ürünleri')
    ) {
      return false;
    }

    if (
      excludedSet.has('Beyaz Et') &&
      (lowerName.includes('tavuk') || lowerName.includes('hindi'))
    ) {
      return false;
    }

    if (
      excludedSet.has('Kırmızı Et') &&
      (lowerName.includes('kıyma') || lowerName.includes('dana') || lowerName.includes('etli'))
    ) {
      return false;
    }

    return true;
  });
}

/**
 * Aday havuzundan haftalık raf ömrü + beslenme profili + tekrar önleme puanlarına göre
 * en uygun yemeği seçer.
 */
function pickBestMeal(
  candidates,
  dayNumber,
  lastUsedDayMap,
  dietProfile,
  excludeIds = new Set(),
  randomize = false
) {
  if (!candidates || candidates.length === 0) return null;

  let pool = candidates.filter((m) => !excludeIds.has(m.id));
  if (pool.length === 0) {
    pool = candidates;
  }

  let bestMeal = pool[0];
  let bestScore = -Infinity;

  for (const meal of pool) {
    let score =
      calculateShelfLifeScore(meal, dayNumber) +
      calculateDietProfileScore(meal, dietProfile);

    const lastDay = lastUsedDayMap[meal.id];
    if (lastDay !== undefined) {
      const daysSince = Math.abs(dayNumber - lastDay);
      if (daysSince === 0) score -= 110;
      else if (daysSince === 1) score -= 65;
      else if (daysSince === 2) score -= 45;
      else if (daysSince === 3) score -= 28;
      else if (daysSince <= 5) score -= 12;
    } else {
      score += 18;
    }

    if (randomize) {
      score += Math.random() * 14;
    } else {
      score += ((meal.id * 7 + dayNumber * 13) % 9) * 0.8;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMeal = meal;
    }
  }

  return bestMeal;
}

/**
 * Her hafta (1., 2., 3., 4. Hafta) için dengeli taze protein & sebze ana yemek şablonu.
 * Hafta başında balık/tavuk/kırmızı et, hafta sonuna doğru sebze ve kiler uyumlu geçiş yapar;
 * hiçbir hafta sadece kuru gıdaya bırakılmaz.
 */
function getTargetMainCategoriesForDay(dayNumber, dietProfile) {
  const weekNumber = getWeekForDay(dayNumber);
  const dayIdx = (getDayIndexInWeek(dayNumber) - 1) % 7;

  if (dietProfile === 'sporcu') {
    const athletePatterns = [
      [
        { lunch: 'Beyaz Et', dinner: 'Balık' },
        { lunch: 'Kırmızı Et', dinner: 'Beyaz Et' },
        { lunch: 'Beyaz Et', dinner: 'Balık' },
        { lunch: 'Sebze', dinner: 'Kırmızı Et' },
        { lunch: 'Beyaz Et', dinner: 'Kırmızı Et' },
        { lunch: 'Sebze', dinner: 'Beyaz Et' },
        { lunch: 'Kırmızı Et', dinner: 'Sebze' },
      ],
      [
        { lunch: 'Kırmızı Et', dinner: 'Balık' },
        { lunch: 'Beyaz Et', dinner: 'Kırmızı Et' },
        { lunch: 'Balık', dinner: 'Beyaz Et' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
        { lunch: 'Kırmızı Et', dinner: 'Beyaz Et' },
        { lunch: 'Sebze', dinner: 'Kırmızı Et' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
      ],
    ];
    return athletePatterns[(weekNumber - 1) % athletePatterns.length][dayIdx];
  }

  if (dietProfile === 'diyet') {
    const dietPatterns = [
      [
        { lunch: 'Beyaz Et', dinner: 'Balık' },
        { lunch: 'Sebze', dinner: 'Beyaz Et' },
        { lunch: 'Sebze', dinner: 'Balık' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
        { lunch: 'Sebze', dinner: 'Kırmızı Et' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
        { lunch: 'Sebze', dinner: 'Beyaz Et' },
      ],
      [
        { lunch: 'Sebze', dinner: 'Balık' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
        { lunch: 'Kırmızı Et', dinner: 'Balık' },
        { lunch: 'Sebze', dinner: 'Beyaz Et' },
        { lunch: 'Beyaz Et', dinner: 'Sebze' },
        { lunch: 'Sebze', dinner: 'Kırmızı Et' },
        { lunch: 'Sebze', dinner: 'Beyaz Et' },
      ],
    ];
    return dietPatterns[(weekNumber - 1) % dietPatterns.length][dayIdx];
  }

  // Standart & diğer profiller: 4 haftanın HER BİRİNDE dengeli Balık + Beyaz Et + Kırmızı Et + Sebze
  const weeklyBalancedPatterns = [
    // 1. & 3. Hafta rotasyonu
    [
      { lunch: 'Beyaz Et', dinner: 'Balık' },
      { lunch: 'Sebze', dinner: 'Kırmızı Et' },
      { lunch: 'Beyaz Et', dinner: 'Balık' },
      { lunch: 'Kırmızı Et', dinner: 'Sebze' },
      { lunch: 'Beyaz Et', dinner: 'Sebze' },
      { lunch: 'Sebze', dinner: 'Kırmızı Et' },
      { lunch: 'Sebze', dinner: 'Beyaz Et' },
    ],
    // 2. & 4. Hafta rotasyonu
    [
      { lunch: 'Kırmızı Et', dinner: 'Balık' },
      { lunch: 'Beyaz Et', dinner: 'Sebze' },
      { lunch: 'Sebze', dinner: 'Balık' },
      { lunch: 'Beyaz Et', dinner: 'Kırmızı Et' },
      { lunch: 'Sebze', dinner: 'Beyaz Et' },
      { lunch: 'Kırmızı Et', dinner: 'Sebze' },
      { lunch: 'Sebze', dinner: 'Kırmızı Et' },
    ],
  ];

  return weeklyBalancedPatterns[(weekNumber - 1) % weeklyBalancedPatterns.length][dayIdx];
}

function selectMainDishByCategory(
  byCategory,
  targetCategory,
  dayNumber,
  lastUsedDayMap,
  dietProfile,
  excludeIds,
  randomize,
  excludedCategoriesSet = new Set()
) {
  const baseOrder = [
    targetCategory,
    'Beyaz Et',
    'Kırmızı Et',
    'Sebze',
    'Balık',
    'Pilav/Makarna',
  ];

  const seen = new Set();
  const fallbackOrder = [];
  for (const cat of baseOrder) {
    if (!seen.has(cat) && !excludedCategoriesSet.has(cat)) {
      seen.add(cat);
      fallbackOrder.push(cat);
    }
  }

  for (const cat of fallbackOrder) {
    const list = byCategory[cat];
    if (list && list.length > 0) {
      return pickBestMeal(list, dayNumber, lastUsedDayMap, dietProfile, excludeIds, randomize);
    }
  }

  // Tüm ana kategoriler kullanıcı tarafından kapatıldıysa kalan herhangi bir güvenli yemekten seç
  for (const cat of ['Sebze', 'Pilav/Makarna', 'Çorba', 'Kahvaltılık']) {
    const list = byCategory[cat];
    if (list && list.length > 0) {
      return pickBestMeal(list, dayNumber, lastUsedDayMap, dietProfile, excludeIds, randomize);
    }
  }
  return null;
}

function groupMealsByCategory(meals) {
  const byCategory = {
    'Kahvaltılık': [],
    'Çorba': [],
    'Balık': [],
    'Beyaz Et': [],
    'Kırmızı Et': [],
    'Sebze': [],
    'Pilav/Makarna': [],
  };

  for (const meal of meals) {
    if (byCategory[meal.category]) {
      byCategory[meal.category].push(meal);
    }
  }
  return byCategory;
}

/**
 * Belirli bir gün aralığı (tek hafta veya tüm ay içindeki bir hafta) için öğünleri planlar.
 */
function buildPlanEntriesForWeek({
  weekMeta,
  safeMeals,
  excludedCategories,
  dietProfile,
  lastUsedDayMap,
  randomize,
}) {
  const weekSafeMeals = filterMealsForWeek(safeMeals, excludedCategories);
  const effectivePool = weekSafeMeals.length > 0 ? weekSafeMeals : safeMeals;
  const byCategory = groupMealsByCategory(effectivePool);
  const excludedSet = new Set(excludedCategories || []);
  const entries = [];

  for (let day = weekMeta.minDay; day <= weekMeta.maxDay; day++) {
    const usedToday = new Set();

    // --- KAHVALTI ---
    const breakfastPool =
      byCategory['Kahvaltılık'].length > 0 ? byCategory['Kahvaltılık'] : effectivePool;
    const breakfast = pickBestMeal(
      breakfastPool,
      day,
      lastUsedDayMap,
      dietProfile,
      usedToday,
      randomize
    );
    if (breakfast) {
      entries.push({ day_number: day, meal_type: 'Kahvaltı', meal_id: breakfast.id, is_active: 1 });
      usedToday.add(breakfast.id);
      lastUsedDayMap[breakfast.id] = day;
    }

    const targets = getTargetMainCategoriesForDay(day, dietProfile);

    // --- ÖĞLE YEMEĞİ (Çorba + Ana Yemek) ---
    const lunchSoup = pickBestMeal(
      byCategory['Çorba'],
      day,
      lastUsedDayMap,
      dietProfile,
      usedToday,
      randomize
    );
    if (lunchSoup) {
      entries.push({ day_number: day, meal_type: 'Öğle', meal_id: lunchSoup.id, is_active: 1 });
      usedToday.add(lunchSoup.id);
      lastUsedDayMap[lunchSoup.id] = day;
    }

    const lunchMain = selectMainDishByCategory(
      byCategory,
      targets.lunch,
      day,
      lastUsedDayMap,
      dietProfile,
      usedToday,
      randomize,
      excludedSet
    );
    if (lunchMain) {
      entries.push({ day_number: day, meal_type: 'Öğle', meal_id: lunchMain.id, is_active: 1 });
      usedToday.add(lunchMain.id);
      lastUsedDayMap[lunchMain.id] = day;
    }

    // --- AKŞAM YEMEĞİ (Çorba + Ana Yemek + Pilav/Makarna) ---
    const dinnerSoup = pickBestMeal(
      byCategory['Çorba'],
      day,
      lastUsedDayMap,
      dietProfile,
      usedToday,
      randomize
    );
    if (dinnerSoup) {
      entries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerSoup.id, is_active: 1 });
      usedToday.add(dinnerSoup.id);
      lastUsedDayMap[dinnerSoup.id] = day;
    }

    const dinnerMain = selectMainDishByCategory(
      byCategory,
      targets.dinner,
      day,
      lastUsedDayMap,
      dietProfile,
      usedToday,
      randomize,
      excludedSet
    );
    if (dinnerMain) {
      entries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerMain.id, is_active: 1 });
      usedToday.add(dinnerMain.id);
      lastUsedDayMap[dinnerMain.id] = day;
    }

    // Diyet profilinde akşamları her zaman ağır karbonhidrat yerine gün aşırı hafif yan ürün
    const includeSide = dietProfile !== 'diyet' || day % 2 === 1;
    if (includeSide) {
      const dinnerSide = pickBestMeal(
        byCategory['Pilav/Makarna'],
        day,
        lastUsedDayMap,
        dietProfile,
        usedToday,
        randomize
      );
      if (dinnerSide) {
        entries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerSide.id, is_active: 1 });
        usedToday.add(dinnerSide.id);
        lastUsedDayMap[dinnerSide.id] = day;
      }
    }
  }

  return entries;
}

/**
 * Kullanıcı için 30 günlük akıllı yemek takvimini (1-4. hafta tercihlerini ve haftalık
 * taze ürün döngüsünü gözeterek) üretir ve SQLite'a kaydeder.
 */
export async function generateAndSave30DayPlan(userId, randomize = false) {
  const [user, safeMeals, weeklyPrefs] = await Promise.all([
    getUserById(userId),
    getSafeMealsForUser(userId),
    getWeeklyPreferences(userId),
  ]);

  const dietProfile = user?.diet_profile || 'standart';

  if (safeMeals.length === 0) {
    throw new Error(
      'Seçtiğiniz alerjen ve beslenme profili kombinasyonu için uygun yemek bulunamadı. Lütfen tercihlerinizi gözden geçirin.'
    );
  }

  const planEntries = [];
  const lastUsedDayMap = {};

  for (const weekMeta of WEEKS) {
    const excluded = weeklyPrefs[weekMeta.weekNumber] || [];
    const weekEntries = buildPlanEntriesForWeek({
      weekMeta,
      safeMeals,
      excludedCategories: excluded,
      dietProfile,
      lastUsedDayMap,
      randomize,
    });
    planEntries.push(...weekEntries);
  }

  await saveMealPlanForUser(userId, planEntries);

  return {
    entriesCount: planEntries.length,
    safeMealsCount: safeMeals.length,
  };
}

/**
 * Sadece seçilen tek bir haftanın (1., 2., 3. veya 4. Hafta) menüsünü, o haftanın
 * taze ürün tercihlerine göre yeniden üretir; diğer haftaları ve alışveriş tiklerini korur.
 */
export async function regenerateWeekPlan(userId, weekNumber, randomize = false) {
  const weekMeta = getWeekMeta(weekNumber);
  const [user, safeMeals, weeklyPrefs, existingPlan] = await Promise.all([
    getUserById(userId),
    getSafeMealsForUser(userId),
    getWeeklyPreferences(userId),
    getUserMealPlan(userId),
  ]);

  const dietProfile = user?.diet_profile || 'standart';

  if (safeMeals.length === 0) {
    throw new Error(
      'Seçtiğiniz alerjen ve beslenme profili kombinasyonu için uygun yemek bulunamadı.'
    );
  }

  // Komşu haftalardaki yemekleri tekrar etmemek için önceki günlerin kullanım haritasını doldur
  const lastUsedDayMap = {};
  for (const row of existingPlan) {
    if (row.day_number < weekMeta.minDay) {
      const prev = lastUsedDayMap[row.meal_id];
      if (prev === undefined || row.day_number > prev) {
        lastUsedDayMap[row.meal_id] = row.day_number;
      }
    }
  }

  const excluded = weeklyPrefs[weekMeta.weekNumber] || [];
  const weekEntries = buildPlanEntriesForWeek({
    weekMeta,
    safeMeals,
    excludedCategories: excluded,
    dietProfile,
    lastUsedDayMap,
    randomize,
  });

  await saveWeekMealPlanForUser(
    userId,
    weekMeta.weekNumber,
    weekMeta.minDay,
    weekMeta.maxDay,
    weekEntries
  );

  return {
    weekNumber: weekMeta.weekNumber,
    entriesCount: weekEntries.length,
    excludedCategories: excluded,
  };
}
