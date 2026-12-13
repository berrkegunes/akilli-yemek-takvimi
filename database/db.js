/**
 * Veritabanı Yönetim Modülü (database/db.js)
 * Tüm expo-sqlite ilişkisel veritabanı işlemleri (şema oluşturma,
 * seed data yükleme, kullanıcı auth, hane kişi sayısı & yaşam tarzı profili,
 * alerjen yönetimi, 30 günlük takvim CRUD, kalori & porsiyon verileri,
 * sanal buzdolabı toplama ve SQLite Inspector) bu dosyada toplanmıştır.
 */

import * as SQLite from 'expo-sqlite';
import { INGREDIENTS_SEED, MEALS_SEED } from './seedData';
import { WEEKS, getWeekMeta } from '../utils/constants';

const DB_NAME = 'akilli_yemek_takvimi_v3.db';

// Tekil (Singleton) veritabanı bağlantı örneği
let dbInstance = null;

/**
 * SQLite veritabanı bağlantısını döndürür (henüz açılmadıysa açar).
 */
export async function getDatabase() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

/**
 * Uygulama ilk açıldığında tabloları oluşturur, olası şema göçlerini uygular
 * ve Türk mutfağı başlangıç verilerini (seed data) tek seferlik olarak yükler.
 */
export async function initDatabase() {
  const db = await getDatabase();

  // İlişkisel bütünlük için Foreign Key desteğini etkinleştir
  await db.execAsync('PRAGMA foreign_keys = ON;');

  // 1. İlişkisel tabloları oluştur
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      household_size INTEGER NOT NULL DEFAULT 1,
      diet_profile TEXT NOT NULL DEFAULT 'standart',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_allergens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      allergen_name TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      unit TEXT NOT NULL,
      shelf_life_days INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      meal_type TEXT NOT NULL,
      category TEXT NOT NULL,
      allergens TEXT NOT NULL DEFAULT '',
      calories INTEGER NOT NULL DEFAULT 300,
      protein_g INTEGER NOT NULL DEFAULT 15,
      pot_servings INTEGER NOT NULL DEFAULT 4,
      diet_tags TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS meal_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meal_id INTEGER NOT NULL,
      ingredient_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE,
      FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS meal_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      day_number INTEGER NOT NULL,
      meal_type TEXT NOT NULL,
      meal_id INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS shopping_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      week_number INTEGER NOT NULL DEFAULT 1,
      ingredient_id INTEGER NOT NULL,
      is_checked INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, week_number, ingredient_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weekly_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      week_number INTEGER NOT NULL,
      excluded_categories TEXT NOT NULL DEFAULT '',
      UNIQUE(user_id, week_number),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 2. Güvenli sütun göçü (migration) kontrolleri
  const userCols = new Set(
    (await db.getAllAsync('PRAGMA table_info(users);')).map((c) => c.name)
  );
  if (!userCols.has('household_size')) {
    await db.execAsync('ALTER TABLE users ADD COLUMN household_size INTEGER NOT NULL DEFAULT 1;');
  }
  if (!userCols.has('diet_profile')) {
    await db.execAsync("ALTER TABLE users ADD COLUMN diet_profile TEXT NOT NULL DEFAULT 'standart';");
  }
  if (!userCols.has('onboarding_completed')) {
    await db.execAsync('ALTER TABLE users ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0;');
  }

  const mealCols = new Set(
    (await db.getAllAsync('PRAGMA table_info(meals);')).map((c) => c.name)
  );
  if (!mealCols.has('calories')) {
    await db.execAsync('ALTER TABLE meals ADD COLUMN calories INTEGER NOT NULL DEFAULT 300;');
  }
  if (!mealCols.has('protein_g')) {
    await db.execAsync('ALTER TABLE meals ADD COLUMN protein_g INTEGER NOT NULL DEFAULT 15;');
  }
  if (!mealCols.has('pot_servings')) {
    await db.execAsync('ALTER TABLE meals ADD COLUMN pot_servings INTEGER NOT NULL DEFAULT 4;');
  }
  if (!mealCols.has('diet_tags')) {
    await db.execAsync("ALTER TABLE meals ADD COLUMN diet_tags TEXT NOT NULL DEFAULT '';");
  }

  // shopping_checks tablosu eski sürümde week_number içermiyorsa haftalık yapıya göç ettir
  const checkCols = new Set(
    (await db.getAllAsync('PRAGMA table_info(shopping_checks);')).map((c) => c.name)
  );
  if (!checkCols.has('week_number')) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE shopping_checks_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          week_number INTEGER NOT NULL DEFAULT 1,
          ingredient_id INTEGER NOT NULL,
          is_checked INTEGER NOT NULL DEFAULT 0,
          UNIQUE(user_id, week_number, ingredient_id),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
        );
        INSERT OR IGNORE INTO shopping_checks_v2 (user_id, week_number, ingredient_id, is_checked)
        SELECT user_id, 1, ingredient_id, is_checked FROM shopping_checks;
        DROP TABLE shopping_checks;
        ALTER TABLE shopping_checks_v2 RENAME TO shopping_checks;
      `);
    });
  }

  // 3. Başlangıç verisi (Seed Data) daha önce eklendi mi kontrol et
  const mealCountRow = await db.getFirstAsync('SELECT COUNT(*) as count FROM meals;');
  if (!mealCountRow || mealCountRow.count === 0) {
    await seedInitialData(db);
  }
}

/**
 * Türk mutfağına uygun malzemeleri, yemekleri (kalori, protein, porsiyon verimi dahil)
 * ve yemek-malzeme ilişkilerini tek bir transaction içinde yükler.
 */
async function seedInitialData(db) {
  await db.withTransactionAsync(async () => {
    const ingredientMap = {};

    for (const ing of INGREDIENTS_SEED) {
      const result = await db.runAsync(
        'INSERT OR IGNORE INTO ingredients (name, unit, shelf_life_days) VALUES (?, ?, ?);',
        [ing.name, ing.unit, ing.shelf_life_days]
      );
      if (result.lastInsertRowId) {
        ingredientMap[ing.name] = result.lastInsertRowId;
      } else {
        const existing = await db.getFirstAsync(
          'SELECT id FROM ingredients WHERE name = ?;',
          [ing.name]
        );
        if (existing) ingredientMap[ing.name] = existing.id;
      }
    }

    for (const meal of MEALS_SEED) {
      const mealResult = await db.runAsync(
        `INSERT OR IGNORE INTO meals
          (name, meal_type, category, allergens, calories, protein_g, pot_servings, diet_tags)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          meal.name,
          meal.meal_type,
          meal.category,
          meal.allergens || '',
          meal.calories || 300,
          meal.protein_g || 15,
          meal.pot_servings || 4,
          meal.diet_tags || '',
        ]
      );

      let mealId = mealResult.lastInsertRowId;
      if (!mealId) {
        const existingMeal = await db.getFirstAsync(
          'SELECT id FROM meals WHERE name = ?;',
          [meal.name]
        );
        mealId = existingMeal?.id;
      }

      if (mealId && Array.isArray(meal.ingredients)) {
        for (const item of meal.ingredients) {
          const ingId = ingredientMap[item.name];
          if (ingId) {
            await db.runAsync(
              'INSERT INTO meal_ingredients (meal_id, ingredient_id, amount) VALUES (?, ?, ?);',
              [mealId, ingId, item.amount]
            );
          }
        }
      }
    }
  });
}

// ============================================================================
// KULLANICI (AUTH) VE KİŞİSEL TERCİH İŞLEMLERİ
// ============================================================================

export async function registerUser({ fullName, email, password }) {
  const db = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = fullName.trim();

  const existing = await db.getFirstAsync(
    'SELECT id FROM users WHERE email = ?;',
    [normalizedEmail]
  );
  if (existing) {
    throw new Error('Bu e-posta adresi ile daha önce kayıt olunmuş.');
  }

  const result = await db.runAsync(
    `INSERT INTO users (full_name, email, password, household_size, diet_profile, onboarding_completed)
     VALUES (?, ?, ?, 1, 'standart', 0);`,
    [trimmedName, normalizedEmail, password]
  );

  return {
    id: result.lastInsertRowId,
    full_name: trimmedName,
    email: normalizedEmail,
    household_size: 1,
    diet_profile: 'standart',
    onboarding_completed: 0,
  };
}

export async function loginUser({ email, password }) {
  const db = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();

  const user = await db.getFirstAsync(
    `SELECT id, full_name, email, household_size, diet_profile, onboarding_completed
     FROM users WHERE email = ? AND password = ?;`,
    [normalizedEmail, password]
  );

  if (!user) {
    throw new Error('E-posta adresi veya şifre hatalı.');
  }

  return user;
}

export async function getUserById(userId) {
  const db = await getDatabase();
  return db.getFirstAsync(
    `SELECT id, full_name, email, household_size, diet_profile, onboarding_completed
     FROM users WHERE id = ?;`,
    [userId]
  );
}

/**
 * Kullanıcının evde yaşayan kişi sayısını ve opsiyonel beslenme profilini günceller.
 */
export async function updateUserPreferences(userId, { householdSize, dietProfile }) {
  const db = await getDatabase();
  const safeSize = Math.max(1, Math.min(12, Number(householdSize) || 1));
  const safeDiet = dietProfile || 'standart';

  await db.runAsync(
    'UPDATE users SET household_size = ?, diet_profile = ? WHERE id = ?;',
    [safeSize, safeDiet, userId]
  );

  return getUserById(userId);
}

/**
 * Onboarding tamamlandığında kişi sayısı, yaşam tarzı profili ve alerjenleri
 * tek bir atomik transaction içinde kaydeder.
 */
export async function saveOnboardingProfile(userId, { householdSize, dietProfile, allergens }) {
  const db = await getDatabase();
  const safeSize = Math.max(1, Math.min(12, Number(householdSize) || 1));
  const safeDiet = dietProfile || 'standart';

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE users
       SET household_size = ?, diet_profile = ?, onboarding_completed = 1
       WHERE id = ?;`,
      [safeSize, safeDiet, userId]
    );
    await db.runAsync('DELETE FROM user_allergens WHERE user_id = ?;', [userId]);
    for (const allergen of allergens || []) {
      await db.runAsync(
        'INSERT INTO user_allergens (user_id, allergen_name) VALUES (?, ?);',
        [userId, allergen]
      );
    }
  });

  return getUserById(userId);
}

// ============================================================================
// ALERJEN YÖNETİMİ İŞLEMLERİ
// ============================================================================

export async function getUserAllergens(userId) {
  const db = await getDatabase();
  const rows = await db.getAllAsync(
    'SELECT allergen_name FROM user_allergens WHERE user_id = ? ORDER BY allergen_name ASC;',
    [userId]
  );
  return rows.map((r) => r.allergen_name);
}

export async function saveUserAllergens(userId, allergens) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM user_allergens WHERE user_id = ?;', [userId]);
    for (const allergen of allergens) {
      await db.runAsync(
        'INSERT INTO user_allergens (user_id, allergen_name) VALUES (?, ?);',
        [userId, allergen]
      );
    }
    await db.runAsync(
      'UPDATE users SET onboarding_completed = 1 WHERE id = ?;',
      [userId]
    );
  });
}

// ============================================================================
// YEMEK VE MALZEME SORGULARI
// ============================================================================

export async function getAllMealsWithShelfLife() {
  const db = await getDatabase();
  const rows = await db.getAllAsync(`
    SELECT
      m.id,
      m.name,
      m.meal_type,
      m.category,
      m.allergens,
      m.calories,
      m.protein_g,
      m.pot_servings,
      m.diet_tags,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life_days,
      COALESCE(AVG(i.shelf_life_days), 30) AS avg_shelf_life_days
    FROM meals m
    LEFT JOIN meal_ingredients mi ON mi.meal_id = m.id
    LEFT JOIN ingredients i ON i.id = mi.ingredient_id
    GROUP BY m.id
    ORDER BY min_shelf_life_days ASC, m.name ASC;
  `);

  return rows.map((row) => ({
    ...row,
    allergenList: row.allergens
      ? row.allergens.split(',').map((a) => a.trim()).filter(Boolean)
      : [],
    dietTagList: row.diet_tags
      ? row.diet_tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [],
  }));
}

/**
 * Kullanıcının alerjenlerini (ve Vejetaryen profil seçildiyse et/tavuk/balık kategorilerini)
 * İÇERMEYEN tüm güvenli yemekleri döndürür.
 */
export async function getSafeMealsForUser(userId, categoryFilter = null) {
  const [user, userAllergens, allMeals] = await Promise.all([
    getUserById(userId),
    getUserAllergens(userId),
    getAllMealsWithShelfLife(),
  ]);

  const allergenSet = new Set(userAllergens.map((a) => a.toLowerCase()));
  const isVegetarian = user?.diet_profile === 'vejetaryen';
  const meatCategories = new Set(['Balık', 'Beyaz Et', 'Kırmızı Et']);

  return allMeals.filter((meal) => {
    const hasAllergen = meal.allergenList.some((a) =>
      allergenSet.has(a.toLowerCase())
    );
    if (hasAllergen) return false;

    // Vejetaryen kullanıcılar için et, tavuk ve balık içeren yemekleri ele
    if (isVegetarian) {
      if (meatCategories.has(meal.category)) return false;
      if (meal.name.toLowerCase().includes('tavuk')) return false;
    }

    if (categoryFilter && meal.category !== categoryFilter) {
      return false;
    }
    return true;
  });
}

export async function getMealIngredients(mealId) {
  const db = await getDatabase();
  return db.getAllAsync(
    `
    SELECT
      i.id,
      i.name,
      i.unit,
      i.shelf_life_days,
      mi.amount
    FROM meal_ingredients mi
    INNER JOIN ingredients i ON i.id = mi.ingredient_id
    WHERE mi.meal_id = ?
    ORDER BY i.shelf_life_days ASC, i.name ASC;
    `,
    [mealId]
  );
}

// ============================================================================
// 30 GÜNLÜK YEMEK TAKVİMİ (MEAL PLANS) İŞLEMLERİ
// ============================================================================

export async function hasMealPlan(userId) {
  const db = await getDatabase();
  const row = await db.getFirstAsync(
    'SELECT COUNT(*) as count FROM meal_plans WHERE user_id = ?;',
    [userId]
  );
  return (row?.count || 0) > 0;
}

export async function saveMealPlanForUser(userId, planEntries) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM meal_plans WHERE user_id = ?;', [userId]);
    await db.runAsync('DELETE FROM shopping_checks WHERE user_id = ?;', [userId]);

    for (const entry of planEntries) {
      await db.runAsync(
        `INSERT INTO meal_plans (user_id, day_number, meal_type, meal_id, is_active)
         VALUES (?, ?, ?, ?, ?);`,
        [userId, entry.day_number, entry.meal_type, entry.meal_id, entry.is_active ?? 1]
      );
    }
  });
}

/**
 * Sadece belirli bir haftanın (örn. 1. Hafta: Gün 1-7) yemek planını ve o haftanın
 * alışveriş tiklerini günceller; diğer haftaların plan ve tiklerine dokunmaz.
 */
export async function saveWeekMealPlanForUser(userId, weekNumber, minDay, maxDay, planEntries) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM meal_plans WHERE user_id = ? AND day_number BETWEEN ? AND ?;',
      [userId, minDay, maxDay]
    );
    await db.runAsync(
      'DELETE FROM shopping_checks WHERE user_id = ? AND week_number = ?;',
      [userId, weekNumber]
    );

    for (const entry of planEntries) {
      await db.runAsync(
        `INSERT INTO meal_plans (user_id, day_number, meal_type, meal_id, is_active)
         VALUES (?, ?, ?, ?, ?);`,
        [userId, entry.day_number, entry.meal_type, entry.meal_id, entry.is_active ?? 1]
      );
    }
  });
}

// ============================================================================
// HAFTALIK TAZE ÜRÜN / KATEGORİ TERCİHLERİ (WEEKLY PREFERENCES)
// ============================================================================

/**
 * Kullanıcının 1-4. hafta için hariç tuttuğu kategorileri döndürür.
 * Örn: { 1: ['Balık'], 2: [], 3: [], 4: [] }
 */
export async function getWeeklyPreferences(userId) {
  const db = await getDatabase();
  const rows = await db.getAllAsync(
    'SELECT week_number, excluded_categories FROM weekly_preferences WHERE user_id = ?;',
    [userId]
  );

  const prefs = { 1: [], 2: [], 3: [], 4: [] };
  for (const row of rows) {
    const w = Number(row.week_number);
    if (w >= 1 && w <= 4) {
      prefs[w] = row.excluded_categories
        ? row.excluded_categories
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean)
        : [];
    }
  }
  return prefs;
}

export async function saveWeeklyPreference(userId, weekNumber, excludedCategories) {
  const db = await getDatabase();
  const normalized = Array.from(
    new Set((excludedCategories || []).map((c) => c.trim()).filter(Boolean))
  ).join(',');

  await db.runAsync(
    `INSERT INTO weekly_preferences (user_id, week_number, excluded_categories)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, week_number)
     DO UPDATE SET excluded_categories = excluded.excluded_categories;`,
    [userId, Number(weekNumber), normalized]
  );
}

export async function getUserMealPlan(userId) {
  const db = await getDatabase();
  return db.getAllAsync(
    `
    SELECT
      mp.id AS plan_id,
      mp.day_number,
      mp.meal_type,
      mp.meal_id,
      mp.is_active,
      m.name AS meal_name,
      m.category,
      m.allergens,
      m.calories,
      m.protein_g,
      m.pot_servings,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life_days
    FROM meal_plans mp
    INNER JOIN meals m ON m.id = mp.meal_id
    LEFT JOIN meal_ingredients mi ON mi.meal_id = m.id
    LEFT JOIN ingredients i ON i.id = mi.ingredient_id
    WHERE mp.user_id = ?
    GROUP BY mp.id
    ORDER BY
      mp.day_number ASC,
      CASE mp.meal_type
        WHEN 'Kahvaltı' THEN 1
        WHEN 'Öğle' THEN 2
        WHEN 'Akşam' THEN 3
        ELSE 4
      END ASC,
      CASE m.category
        WHEN 'Kahvaltılık' THEN 1
        WHEN 'Çorba' THEN 2
        WHEN 'Balık' THEN 3
        WHEN 'Beyaz Et' THEN 4
        WHEN 'Kırmızı Et' THEN 5
        WHEN 'Sebze' THEN 6
        WHEN 'Pilav/Makarna' THEN 7
        ELSE 8
      END ASC;
    `,
    [userId]
  );
}

export async function getDayMeals(userId, dayNumber) {
  const db = await getDatabase();
  return db.getAllAsync(
    `
    SELECT
      mp.id AS plan_id,
      mp.day_number,
      mp.meal_type,
      mp.meal_id,
      mp.is_active,
      m.name AS meal_name,
      m.category,
      m.allergens,
      m.calories,
      m.protein_g,
      m.pot_servings,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life_days
    FROM meal_plans mp
    INNER JOIN meals m ON m.id = mp.meal_id
    LEFT JOIN meal_ingredients mi ON mi.meal_id = m.id
    LEFT JOIN ingredients i ON i.id = mi.ingredient_id
    WHERE mp.user_id = ? AND mp.day_number = ?
    GROUP BY mp.id
    ORDER BY
      CASE mp.meal_type
        WHEN 'Kahvaltı' THEN 1
        WHEN 'Öğle' THEN 2
        WHEN 'Akşam' THEN 3
        ELSE 4
      END ASC,
      CASE m.category
        WHEN 'Kahvaltılık' THEN 1
        WHEN 'Çorba' THEN 2
        WHEN 'Balık' THEN 3
        WHEN 'Beyaz Et' THEN 4
        WHEN 'Kırmızı Et' THEN 5
        WHEN 'Sebze' THEN 6
        WHEN 'Pilav/Makarna' THEN 7
        ELSE 8
      END ASC;
    `,
    [userId, dayNumber]
  );
}

export async function toggleMealSlotActive(userId, dayNumber, mealType, isActive) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE meal_plans
     SET is_active = ?
     WHERE user_id = ? AND day_number = ? AND meal_type = ?;`,
    [isActive ? 1 : 0, userId, dayNumber, mealType]
  );
}

export async function replaceMealInPlan(planId, newMealId) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE meal_plans SET meal_id = ?, is_active = 1 WHERE id = ?;',
    [newMealId, planId]
  );
}

export async function addMealToPlan(userId, dayNumber, mealType, mealId) {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO meal_plans (user_id, day_number, meal_type, meal_id, is_active)
     VALUES (?, ?, ?, ?, 1);`,
    [userId, dayNumber, mealType, mealId]
  );
  return result.lastInsertRowId;
}

export async function removeMealFromPlan(planId) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE meal_plans SET is_active = 0 WHERE id = ?;',
    [planId]
  );
}

// ============================================================================
// HAFTALIK MARKET LİSTESİ / SANAL BUZDOLABI SORGULARI (KİŞİ SAYISINA GÖRE ÖLÇEKLİ)
// ============================================================================

/**
 * Kullanıcının AKTİF (is_active = 1) yemek takvimindeki malzemeleri SQLite GROUP BY + SUM
 * kullanarak toplar ve evde yaşayan kişi sayısı (users.household_size) ile çarpar.
 *
 * weekNumber (1..4) verildiğinde yalnızca o haftanın (1-7, 8-14, 15-21, 22-30. günler)
 * market listesini ve o haftaya özel alışveriş tiklerini döndürür.
 * weekNumber null ise genel özet (ör. profil toplam benzersiz malzeme sayısı) için tüm ayı döner.
 */
export async function getVirtualFridgeIngredients(userId, weekNumber = null) {
  const db = await getDatabase();

  if (weekNumber !== null && weekNumber !== undefined) {
    const week = getWeekMeta(weekNumber);
    return db.getAllAsync(
      `
      SELECT
        i.id AS ingredient_id,
        i.name,
        i.unit,
        i.shelf_life_days,
        SUM(mi.amount) AS per_person_amount,
        SUM(mi.amount) * COALESCE(u.household_size, 1) AS total_amount,
        COALESCE(u.household_size, 1) AS household_size,
        COUNT(DISTINCT mp.id) AS usage_count,
        MIN(mp.day_number) AS first_used_day,
        ? AS week_number,
        COALESCE(sc.is_checked, 0) AS is_checked
      FROM meal_plans mp
      INNER JOIN users u ON u.id = mp.user_id
      INNER JOIN meal_ingredients mi ON mi.meal_id = mp.meal_id
      INNER JOIN ingredients i ON i.id = mi.ingredient_id
      LEFT JOIN shopping_checks sc
        ON sc.ingredient_id = i.id
        AND sc.user_id = mp.user_id
        AND sc.week_number = ?
      WHERE mp.user_id = ?
        AND mp.is_active = 1
        AND mp.day_number BETWEEN ? AND ?
      GROUP BY i.id
      ORDER BY i.shelf_life_days ASC, first_used_day ASC, i.name ASC;
      `,
      [week.weekNumber, week.weekNumber, userId, week.minDay, week.maxDay]
    );
  }

  return db.getAllAsync(
    `
    SELECT
      i.id AS ingredient_id,
      i.name,
      i.unit,
      i.shelf_life_days,
      SUM(mi.amount) AS per_person_amount,
      SUM(mi.amount) * COALESCE(u.household_size, 1) AS total_amount,
      COALESCE(u.household_size, 1) AS household_size,
      COUNT(DISTINCT mp.id) AS usage_count,
      MIN(mp.day_number) AS first_used_day,
      COALESCE(MAX(sc.is_checked), 0) AS is_checked
    FROM meal_plans mp
    INNER JOIN users u ON u.id = mp.user_id
    INNER JOIN meal_ingredients mi ON mi.meal_id = mp.meal_id
    INNER JOIN ingredients i ON i.id = mi.ingredient_id
    LEFT JOIN shopping_checks sc
      ON sc.ingredient_id = i.id AND sc.user_id = mp.user_id
    WHERE mp.user_id = ? AND mp.is_active = 1
    GROUP BY i.id
    ORDER BY i.shelf_life_days ASC, first_used_day ASC, i.name ASC;
    `,
    [userId]
  );
}

/**
 * 1-4. haftaların her biri için toplam malzeme, alınan malzeme ve taze ürün (<=10 gün)
 * özet sayılarını döndürür (hafta seçici sekmelerdeki ilerleme rozetleri için).
 */
export async function getWeeklyShoppingOverview(userId) {
  const results = await Promise.all(
    WEEKS.map(async (week) => {
      const items = await getVirtualFridgeIngredients(userId, week.weekNumber);
      const totalCount = items.length;
      const checkedCount = items.filter((i) => i.is_checked === 1).length;
      const urgentCount = items.filter((i) => i.shelf_life_days <= 3).length;
      return {
        ...week,
        totalCount,
        checkedCount,
        urgentCount,
      };
    })
  );
  return results;
}

export async function toggleShoppingCheck(userId, ingredientId, isChecked, weekNumber = 1) {
  const db = await getDatabase();
  const safeWeek = Number(weekNumber) || 1;
  await db.runAsync(
    `INSERT INTO shopping_checks (user_id, week_number, ingredient_id, is_checked)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, week_number, ingredient_id)
     DO UPDATE SET is_checked = excluded.is_checked;`,
    [userId, safeWeek, ingredientId, isChecked ? 1 : 0]
  );
}

export async function clearAllShoppingChecks(userId, weekNumber = null) {
  const db = await getDatabase();
  if (weekNumber !== null && weekNumber !== undefined) {
    await db.runAsync(
      'DELETE FROM shopping_checks WHERE user_id = ? AND week_number = ?;',
      [userId, Number(weekNumber)]
    );
    return;
  }
  await db.runAsync('DELETE FROM shopping_checks WHERE user_id = ?;', [userId]);
}

// ============================================================================
// VERİTABANI GÖRÜNTÜLEYİCİ (SQLITE INSPECTOR) SORGULARI
// ============================================================================

const INSPECTABLE_TABLES = [
  'users',
  'user_allergens',
  'ingredients',
  'meals',
  'meal_ingredients',
  'meal_plans',
  'shopping_checks',
  'weekly_preferences',
];

export async function getDatabaseTablesSummary() {
  const db = await getDatabase();
  const tables = [];

  for (const tableName of INSPECTABLE_TABLES) {
    const countRow = await db.getFirstAsync(
      `SELECT COUNT(*) as count FROM ${tableName};`
    );
    const columns = await db.getAllAsync(`PRAGMA table_info(${tableName});`);
    tables.push({
      name: tableName,
      rowCount: countRow?.count || 0,
      columns,
    });
  }

  return {
    dbName: DB_NAME,
    databasePath: db.databasePath || DB_NAME,
    tables,
  };
}

export async function getTableRows(tableName, limit = 150) {
  if (!INSPECTABLE_TABLES.includes(tableName)) {
    throw new Error('Geçersiz tablo adı.');
  }

  const db = await getDatabase();
  const [columns, countRow, rows] = await Promise.all([
    db.getAllAsync(`PRAGMA table_info(${tableName});`),
    db.getFirstAsync(`SELECT COUNT(*) as count FROM ${tableName};`),
    db.getAllAsync(`SELECT * FROM ${tableName} ORDER BY id DESC LIMIT ?;`, [limit]),
  ]);

  return {
    tableName,
    columns,
    rows,
    totalCount: countRow?.count || 0,
  };
}
