// database/db.js
// Tüm yerel ilişkisel SQLite veritabanı işlemleri (expo-sqlite modern async API)

import * as SQLite from 'expo-sqlite';
import { INGREDIENTS_SEED, MEALS_SEED } from './seedData';

let dbInstance = null;

/**
 * Veritabanı bağlantısını tekil (singleton) olarak açar ve döndürür.
 */
async function getDB() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('akilli_yemek_takvimi.db');
    await dbInstance.execAsync('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

/**
 * İlişkisel tabloları oluşturur ve ilk açılışta Türk mutfağı başlangıç verilerini (seed) ekler.
 */
export async function initDatabase() {
  const db = await getDB();

  // 1. Tablo Şemalarının Oluşturulması
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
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
      allergens TEXT DEFAULT ''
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
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE
    );

    -- Alışveriş listesinde tik atılan malzemeleri kalıcı saklamak için yardımcı tablo
    CREATE TABLE IF NOT EXISTS shopping_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      ingredient_id INTEGER NOT NULL,
      is_checked INTEGER DEFAULT 0,
      UNIQUE(user_id, ingredient_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
    );
  `);

  // 2. Seed Data Kontrolü (Yemek tablosu boşsa başlangıç verilerini ekle)
  const countRow = await db.getFirstAsync('SELECT COUNT(*) as count FROM meals;');
  if (!countRow || countRow.count === 0) {
    await seedInitialData(db);
  }
}

/**
 * Malzemeleri, yemekleri ve aralarındaki ilişkisel reçete kayıtlarını tek bir transaction içinde ekler.
 */
async function seedInitialData(db) {
  await db.withTransactionAsync(async () => {
    const ingredientMap = {};

    // Malzemeleri ekle ve ID haritasını oluştur
    for (const ing of INGREDIENTS_SEED) {
      const res = await db.runAsync(
        'INSERT INTO ingredients (name, unit, shelf_life_days) VALUES (?, ?, ?);',
        [ing.name, ing.unit, ing.shelf_life_days]
      );
      ingredientMap[ing.name] = res.lastInsertRowId;
    }

    // Yemekleri ve meal_ingredients ilişkilerini ekle
    for (const meal of MEALS_SEED) {
      const mealRes = await db.runAsync(
        'INSERT INTO meals (name, meal_type, category, allergens) VALUES (?, ?, ?, ?);',
        [meal.name, meal.meal_type, meal.category, meal.allergens]
      );
      const mealId = mealRes.lastInsertRowId;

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
  });
}

// ============================================================================
// KULLANICI İŞLEMLERİ (AUTH)
// ============================================================================

export async function registerUser(fullName, email, password) {
  const db = await getDB();
  const cleanEmail = email.trim().toLowerCase();

  const existing = await db.getFirstAsync(
    'SELECT id FROM users WHERE email = ?;',
    [cleanEmail]
  );
  if (existing) {
    throw new Error('Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.');
  }

  const res = await db.runAsync(
    'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?);',
    [fullName.trim(), cleanEmail, password]
  );

  return {
    id: res.lastInsertRowId,
    full_name: fullName.trim(),
    email: cleanEmail,
  };
}

export async function loginUser(email, password) {
  const db = await getDB();
  const cleanEmail = email.trim().toLowerCase();

  const user = await db.getFirstAsync(
    'SELECT id, full_name, email FROM users WHERE email = ? AND password = ?;',
    [cleanEmail, password]
  );

  if (!user) {
    throw new Error('E-posta adresi veya şifre hatalı.');
  }

  return user;
}

// ============================================================================
// ALERJEN İŞLEMLERİ
// ============================================================================

export async function getUserAllergens(userId) {
  const db = await getDB();
  const rows = await db.getAllAsync(
    'SELECT allergen_name FROM user_allergens WHERE user_id = ?;',
    [userId]
  );
  return rows.map((r) => r.allergen_name);
}

export async function saveUserAllergens(userId, allergensList) {
  const db = await getDB();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM user_allergens WHERE user_id = ?;', [userId]);
    for (const allergen of allergensList) {
      await db.runAsync(
        'INSERT INTO user_allergens (user_id, allergen_name) VALUES (?, ?);',
        [userId, allergen]
      );
    }
  });
}

// ============================================================================
// YEMEK VE TAKVİM SORGULARI
// ============================================================================

/**
 * Tüm yemekleri içerdikleri en kısa raf ömürlü malzemenin gün sayısıyla (min_shelf_life) birlikte getirir.
 */
export async function getAllMealsWithShelfLife() {
  const db = await getDB();
  return await db.getAllAsync(`
    SELECT 
      m.id,
      m.name,
      m.meal_type,
      m.category,
      m.allergens,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life
    FROM meals m
    LEFT JOIN meal_ingredients mi ON m.id = mi.meal_id
    LEFT JOIN ingredients i ON mi.ingredient_id = i.id
    GROUP BY m.id
    ORDER BY min_shelf_life ASC, m.name ASC;
  `);
}

/**
 * Kullanıcının 30 günlük yemek planını veritabanına kaydeder (önceki planı sıfırlar).
 */
export async function saveMealPlan(userId, planEntries) {
  const db = await getDB();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM meal_plans WHERE user_id = ?;', [userId]);
    await db.runAsync('DELETE FROM shopping_checks WHERE user_id = ?;', [userId]);

    for (const entry of planEntries) {
      await db.runAsync(
        `INSERT INTO meal_plans (user_id, day_number, meal_type, meal_id, is_active)
         VALUES (?, ?, ?, ?, 1);`,
        [userId, entry.day_number, entry.meal_type, entry.meal_id]
      );
    }
  });
}

/**
 * Kullanıcının mevcut bir takvimi olup olmadığını kontrol eder.
 */
export async function hasUserMealPlan(userId) {
  const db = await getDB();
  const row = await db.getFirstAsync(
    'SELECT COUNT(*) as count FROM meal_plans WHERE user_id = ?;',
    [userId]
  );
  return row && row.count > 0;
}

/**
 * Kullanıcının tüm 30 günlük planını yemek bilgileriyle birlikte getirir.
 */
export async function getUserMealPlan(userId) {
  const db = await getDB();
  return await db.getAllAsync(
    `SELECT 
      mp.id AS plan_id,
      mp.day_number,
      mp.meal_type,
      mp.meal_id,
      mp.is_active,
      m.name AS meal_name,
      m.category,
      m.allergens,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life
    FROM meal_plans mp
    INNER JOIN meals m ON mp.meal_id = m.id
    LEFT JOIN meal_ingredients mi ON m.id = mi.meal_id
    LEFT JOIN ingredients i ON mi.ingredient_id = i.id
    WHERE mp.user_id = ?
    GROUP BY mp.id
    ORDER BY mp.day_number ASC, 
      CASE mp.meal_type 
        WHEN 'Kahvaltı' THEN 1 
        WHEN 'Öğle' THEN 2 
        WHEN 'Akşam' THEN 3 
      END ASC,
      mp.id ASC;`,
    [userId]
  );
}

/**
 * Belirli bir günün tüm öğünlerini (aktif ve pasif) getirir.
 */
export async function getDayMeals(userId, dayNumber) {
  const db = await getDB();
  return await db.getAllAsync(
    `SELECT 
      mp.id AS plan_id,
      mp.day_number,
      mp.meal_type,
      mp.meal_id,
      mp.is_active,
      m.name AS meal_name,
      m.category,
      m.allergens,
      COALESCE(MIN(i.shelf_life_days), 30) AS min_shelf_life
    FROM meal_plans mp
    INNER JOIN meals m ON mp.meal_id = m.id
    LEFT JOIN meal_ingredients mi ON m.id = mi.meal_id
    LEFT JOIN ingredients i ON mi.ingredient_id = i.id
    WHERE mp.user_id = ? AND mp.day_number = ?
    GROUP BY mp.id
    ORDER BY mp.id ASC;`,
    [userId, dayNumber]
  );
}

/**
 * Belirli bir gündeki bir öğünün (ör. Kahvaltı) aktiflik durumunu açar/kapatır (is_active = 0 veya 1).
 */
export async function toggleMealSlotActive(userId, dayNumber, mealType, isActive) {
  const db = await getDB();
  await db.runAsync(
    `UPDATE meal_plans 
     SET is_active = ? 
     WHERE user_id = ? AND day_number = ? AND meal_type = ?;`,
    [isActive ? 1 : 0, userId, dayNumber, mealType]
  );
}

/**
 * Menüdeki bir yemeği başka bir yemekle değiştirir.
 */
export async function replacePlanMeal(planId, newMealId) {
  const db = await getDB();
  await db.runAsync(
    'UPDATE meal_plans SET meal_id = ?, is_active = 1 WHERE id = ?;',
    [newMealId, planId]
  );
}

/**
 * Belirli bir gün ve öğüne yeni bir yemek satırı ekler.
 */
export async function addMealToPlanSlot(userId, dayNumber, mealType, mealId) {
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO meal_plans (user_id, day_number, meal_type, meal_id, is_active)
     VALUES (?, ?, ?, ?, 1);`,
    [userId, dayNumber, mealType, mealId]
  );
}

/**
 * Menüden tek bir yemek satırını tamamen çıkarır.
 */
export async function removePlanMealItem(planId) {
  const db = await getDB();
  await db.runAsync('DELETE FROM meal_plans WHERE id = ?;', [planId]);
}

/**
 * Kullanıcının alerjenlerini içermeyen güvenli yemekleri döndürür (Değiştir / Ekle modalı için).
 */
export async function getSafeMealsForUser(userId) {
  const [allMeals, userAllergens] = await Promise.all([
    getAllMealsWithShelfLife(),
    getUserAllergens(userId),
  ]);

  if (userAllergens.length === 0) return allMeals;

  return allMeals.filter((meal) => {
    if (!meal.allergens) return true;
    const mealAllergenList = meal.allergens.split(',').map((a) => a.trim());
    return !mealAllergenList.some((a) => userAllergens.includes(a));
  });
}

// ============================================================================
// SANAL BUZDOLABI & ALIŞVERİŞ LİSTESİ SORGULARI
// ============================================================================

/**
 * Sadece aktif (is_active = 1) takvim öğünlerindeki tüm malzemeleri miktarlarıyla toplayıp birleştirir.
 */
export async function getVirtualFridgeIngredients(userId) {
  const db = await getDB();
  return await db.getAllAsync(
    `SELECT 
      i.id AS ingredient_id,
      i.name,
      i.unit,
      i.shelf_life_days,
      ROUND(SUM(mi.amount), 1) AS total_amount,
      MIN(mp.day_number) AS earliest_day,
      COALESCE(sc.is_checked, 0) AS is_checked
    FROM meal_plans mp
    INNER JOIN meal_ingredients mi ON mp.meal_id = mi.meal_id
    INNER JOIN ingredients i ON mi.ingredient_id = i.id
    LEFT JOIN shopping_checks sc 
      ON sc.ingredient_id = i.id AND sc.user_id = mp.user_id
    WHERE mp.user_id = ? AND mp.is_active = 1
    GROUP BY i.id
    ORDER BY i.shelf_life_days ASC, i.name ASC;`,
    [userId]
  );
}

/**
 * Alışveriş listesinde malzemenin tik durumunu SQLite'a kaydeder.
 */
export async function toggleShoppingCheck(userId, ingredientId, isChecked) {
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO shopping_checks (user_id, ingredient_id, is_checked)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, ingredient_id) DO UPDATE SET is_checked = excluded.is_checked;`,
    [userId, ingredientId, isChecked ? 1 : 0]
  );
}

/**
 * Kullanıcının tüm alışveriş listesi tiklerini temizler.
 */
export async function resetShoppingChecks(userId) {
  const db = await getDB();
  await db.runAsync('DELETE FROM shopping_checks WHERE user_id = ?;', [userId]);
}