// utils/mealPlanner.js
// Alerjen filtrelemeli, raf ömrü öncelikli ve haftalık dengeli 30 günlük takvim algoritması

import {
  getAllMealsWithShelfLife,
  getUserAllergens,
  saveMealPlan,
} from '../database/db';

/**
 * Bir yemeğin kullanıcının alerjenlerinden herhangi birini içerip içermediğini kontrol eder.
 */
function isMealSafe(meal, userAllergens) {
  if (!userAllergens || userAllergens.length === 0) return true;
  if (!meal.allergens || meal.allergens.trim() === '') return true;

  const mealAllergens = meal.allergens.split(',').map((a) => a.trim());
  return !mealAllergens.some((a) => userAllergens.includes(a));
}

/**
 * Aday havuzundan güne uygun, raf ömrü öncelikli ve tekrar etmeyen bir yemek seçer.
 * - Hafta 1 (Gün 1-7): En kısa raf ömürlüler öncelikli (ascending)
 * - Hafta 2 (Gün 8-14): Orta/kısa raf ömürlüler dengeli
 * - Hafta 3-4 (Gün 15-30): Uzun raf ömürlüler öncelikli (descending)
 */
function pickMealByShelfLife(candidates, dayNumber, recentMealIds, usageCountMap) {
  if (!candidates || candidates.length === 0) return null;

  // Mümkünse son 2 günde seçilen yemekleri dışla
  let pool = candidates.filter((m) => !recentMealIds.includes(m.id));
  if (pool.length === 0) pool = [...candidates];

  // Raf ömrü ve kullanım dengesine göre skorla
  const scored = pool.map((meal) => {
    const usedCount = usageCountMap[meal.id] || 0;
    let shelfScore = 0;

    if (dayNumber <= 3) {
      // İlk 3 gün: 2-3 günlük (balık, et, tavuk) ürünler en yüksek öncelikte
      shelfScore = meal.min_shelf_life <= 3 ? 0 : meal.min_shelf_life * 2;
    } else if (dayNumber <= 7) {
      // 1. Hafta kalanı: 1 haftadan kısa taze ürünler öncelikli
      shelfScore = meal.min_shelf_life <= 7 ? meal.min_shelf_life : meal.min_shelf_life + 40;
    } else if (dayNumber <= 14) {
      // 2. Hafta: Orta ömürlü ürünlere geçiş
      shelfScore = Math.abs(meal.min_shelf_life - 14);
    } else {
      // 3. ve 4. Hafta: Uzun ömürlü (bakliyat, makarna, pirinç, salça) ürünler öncelikli
      shelfScore = meal.min_shelf_life >= 14 ? 0 : (14 - meal.min_shelf_life) * 5;
    }

    // Aynı yemek çok fazla tekrar etmesin diye kullanım cezası + hafif rastgelelik
    const repetitionPenalty = usedCount * 18;
    const jitter = Math.random() * 4;

    return {
      meal,
      score: shelfScore + repetitionPenalty + jitter,
    };
  });

  scored.sort((a, b) => a.score - b.score);
  const chosen = scored[0].meal;

  usageCountMap[chosen.id] = (usageCountMap[chosen.id] || 0) + 1;
  return chosen;
}

/**
 * Kullanıcının alerjenlerine göre 30 günlük dengeli takvimi üretir ve SQLite'a yazar.
 */
export async function generateMonthlyMealPlan(userId) {
  const [allMeals, userAllergens] = await Promise.all([
    getAllMealsWithShelfLife(),
    getUserAllergens(userId),
  ]);

  // 1. Adım: Alerjen içeren tüm yemekleri ele
  const safeMeals = allMeals.filter((meal) => isMealSafe(meal, userAllergens));

  // Kategori bazlı güvenli havuzlar
  const byCategory = {
    'Kahvaltılık': safeMeals.filter((m) => m.category === 'Kahvaltılık'),
    'Çorba': safeMeals.filter((m) => m.category === 'Çorba'),
    'Balık': safeMeals.filter((m) => m.category === 'Balık'),
    'Beyaz Et': safeMeals.filter((m) => m.category === 'Beyaz Et'),
    'Kırmızı Et': safeMeals.filter((m) => m.category === 'Kırmızı Et'),
    'Sebze': safeMeals.filter((m) => m.category === 'Sebze'),
    'Pilav/Makarna': safeMeals.filter((m) => m.category === 'Pilav/Makarna'),
  };

  // Tüm ana yemeklerin birleşik yedek havuzu (bazı kategoriler alerjenden dolayı boş kalırsa)
  const fallbackMains = [
    ...byCategory['Beyaz Et'],
    ...byCategory['Kırmızı Et'],
    ...byCategory['Sebze'],
    ...byCategory['Balık'],
  ];

  // Haftalık dengeli ana yemek kategori rotasyonu
  // İlk günler: Balık (2 gün ömür) -> Beyaz Et (3 gün) -> Kırmızı Et (3 gün) -> Sebze (5-6 gün)
  const week1DinnerRotation = ['Balık', 'Balık', 'Beyaz Et', 'Kırmızı Et', 'Beyaz Et', 'Kırmızı Et', 'Sebze'];
  const week1LunchRotation = ['Beyaz Et', 'Sebze', 'Kırmızı Et', 'Sebze', 'Beyaz Et', 'Sebze', 'Kırmızı Et'];

  // Sonraki haftalar: Uzun ömürlü sebze/bakliyat ve et dengesi
  const laterDinnerRotation = ['Sebze', 'Beyaz Et', 'Sebze', 'Kırmızı Et', 'Sebze', 'Balık', 'Beyaz Et'];
  const laterLunchRotation = ['Sebze', 'Kırmızı Et', 'Sebze', 'Beyaz Et', 'Sebze', 'Sebze', 'Kırmızı Et'];

  const planEntries = [];
  const usageCountMap = {};
  let recentMealIds = [];

  for (let day = 1; day <= 30; day++) {
    const dayIndexInWeek = (day - 1) % 7;
    const isFirstWeek = day <= 7;
    const todayPickedIds = [];

    // ---------------- KAHVALTI ----------------
    const breakfastPool =
      byCategory['Kahvaltılık'].length > 0 ? byCategory['Kahvaltılık'] : safeMeals;
    const breakfast = pickMealByShelfLife(
      breakfastPool,
      day,
      recentMealIds,
      usageCountMap
    );
    if (breakfast) {
      planEntries.push({ day_number: day, meal_type: 'Kahvaltı', meal_id: breakfast.id });
      todayPickedIds.push(breakfast.id);
    }

    // ---------------- ÖĞLE YEMEĞİ (Ana Yemek + Yan Ürün) ----------------
    const lunchTargetCat = isFirstWeek
      ? week1LunchRotation[dayIndexInWeek]
      : laterLunchRotation[dayIndexInWeek];

    const lunchMainPool =
      byCategory[lunchTargetCat]?.length > 0 ? byCategory[lunchTargetCat] : fallbackMains;

    const lunchMain = pickMealByShelfLife(
      lunchMainPool,
      day,
      [...recentMealIds, ...todayPickedIds],
      usageCountMap
    );
    if (lunchMain) {
      planEntries.push({ day_number: day, meal_type: 'Öğle', meal_id: lunchMain.id });
      todayPickedIds.push(lunchMain.id);
    }

    // Öğle yan ürünü (Çorba veya Pilav/Makarna dönüşümlü)
    const lunchSidePool =
      day % 2 === 1 && byCategory['Çorba'].length > 0
        ? byCategory['Çorba']
        : byCategory['Pilav/Makarna'].length > 0
        ? byCategory['Pilav/Makarna']
        : byCategory['Çorba'];

    const lunchSide = pickMealByShelfLife(
      lunchSidePool,
      day,
      [...recentMealIds, ...todayPickedIds],
      usageCountMap
    );
    if (lunchSide) {
      planEntries.push({ day_number: day, meal_type: 'Öğle', meal_id: lunchSide.id });
      todayPickedIds.push(lunchSide.id);
    }

    // ---------------- AKŞAM YEMEĞİ (Çorba + Ana Yemek + Pilav/Makarna) ----------------
    if (byCategory['Çorba'].length > 0) {
      const dinnerSoup = pickMealByShelfLife(
        byCategory['Çorba'],
        day,
        [...recentMealIds, ...todayPickedIds],
        usageCountMap
      );
      if (dinnerSoup) {
        planEntries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerSoup.id });
        todayPickedIds.push(dinnerSoup.id);
      }
    }

    const dinnerTargetCat = isFirstWeek
      ? week1DinnerRotation[dayIndexInWeek]
      : laterDinnerRotation[dayIndexInWeek];

    const dinnerMainPool =
      byCategory[dinnerTargetCat]?.length > 0 ? byCategory[dinnerTargetCat] : fallbackMains;

    const dinnerMain = pickMealByShelfLife(
      dinnerMainPool,
      day,
      [...recentMealIds, ...todayPickedIds],
      usageCountMap
    );
    if (dinnerMain) {
      planEntries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerMain.id });
      todayPickedIds.push(dinnerMain.id);
    }

    if (byCategory['Pilav/Makarna'].length > 0) {
      const dinnerSide = pickMealByShelfLife(
        byCategory['Pilav/Makarna'],
        day,
        [...recentMealIds, ...todayPickedIds],
        usageCountMap
      );
      if (dinnerSide) {
        planEntries.push({ day_number: day, meal_type: 'Akşam', meal_id: dinnerSide.id });
        todayPickedIds.push(dinnerSide.id);
      }
    }

    // Son 2 günün yemeklerini hatırlayarak ertesi gün aynı yemeğin gelmesini engelle
    recentMealIds = [...todayPickedIds];
  }

  // 2. Adım: Oluşturulan 30 günlük takvimi SQLite'a kaydet
  await saveMealPlan(userId, planEntries);
  return planEntries;
}