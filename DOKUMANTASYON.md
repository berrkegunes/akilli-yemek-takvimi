# PROJE DOKÜMANTASYONU

---

## KAPAK SAYFASI

| Alan | Bilgi |
| :--- | :--- |
| **Üniversite Adı** | Piri Reis Üniversitesi |
| **Bölüm Adı** | *(Bölüm adınızı buraya yazınız)* |
| **Dersin Kodu ve Adı** | *(Ders kodu ve adını buraya yazınız)* |
| **Dersi Veren Öğretim Üyesi** | Erkan AYDIN |
| **Öğrenci Adı Soyadı / Okul No** | Miray ÖZDEMİR / *(Okul numaranızı buraya yazınız)* |
| **Projenin Adı** | Akıllı Yemek Takvimi ve Sanal Buzdolabı Mobil Uygulaması |
| **Proje Veriliş Tarihi** | 26 Ekim 2026 |
| **Proje Teslim Tarihi** | 23 Kasım 2026 |

---

## 1. PROJENİN KONUSU

Günümüz hanelerinde plansız gıda alışverişi, besin alerjilerinin takibinde yaşanan zorluklar ve kısa raf ömürlü gıdaların zamanında tüketilmemesi nedeniyle önemli miktarda gıda israfı yaşanmaktadır. **Akıllı Yemek Takvimi ve Sanal Buzdolabı**, Android uyumlu mobil platformda çalışan, yerel ilişkisel veritabanı (`SQLite`) destekli bir beslenme planlama ve mutfak yönetim uygulamasıdır.

Uygulama; kullanıcıların aile bireylerine ait besin alerjilerini (Glüten, Süt Ürünleri, Yumurta, Kuruyemiş, Deniz Ürünleri, Bakliyat) sisteme tanımlamasını sağlar, bu alerjenleri içeren yemekleri otomatik olarak eler ve Türk mutfağına uygun 50 özgün yemek üzerinden **30 günlük dengeli bir yemek takvimi** üretir. Takvim oluşturulurken kısa raf ömürlü malzemeler (balık, tavuk, kıyma, taze yeşillikler) ayın ilk günlerine/haftasına; uzun raf ömürlü kuru gıdalar (bakliyat, pirinç, bulgur, makarna) ise sonraki haftalara planlanır. Ayrıca aktif takvimdeki tüm yemeklerin malzemeleri SQL toplama sorguları ile birleştirilerek raf ömrüne göre gruplanmış **Sanal Buzdolabı ve Alışveriş Listesi** oluşturulur.

---

## 2. BİLİMSEL YÖNTEM(LER)

Bu projede yazılım mühendisliği ve veri yönetimi alanında kabul görmüş aşağıdaki bilimsel yöntem ve yaklaşımlar uygulanmıştır:

1. **İlişkisel Veritabanı Modellemesi ve Normalizasyon (3NF):**
   Veri tekrarını önlemek ve veri bütünlüğünü korumak amacıyla kullanıcılar (`users`), alerjenler (`user_allergens`), malzemeler (`ingredients`), yemekler (`meals`), çoktan-çoğa yemek-malzeme ilişkisi (`meal_ingredients`), takvim kayıtları (`meal_plans`) ve alışveriş tikleri (`shopping_checks`) olmak üzere 7 ilişkisel tablo tasarlanmış ve `FOREIGN KEY` kısıtları (`PRAGMA foreign_keys = ON`) uygulanmıştır.
2. **Kısıt Sağlama / Filtreleme Yöntemi (Constraint Filtering):**
   Kullanıcının tanımladığı alerjen kümesi $A_u$ ile her yemeğin alerjen kümesi $A_m$ karşılaştırılır. Yalnızca $A_u \cap A_m = \emptyset$ koşulunu sağlayan yemekler aday havuzuna alınarak %100 alerjen güvenliği sağlanır.
3. **Sezgisel Puanlama Tabanlı Raf Ömrü Önceliklendirmesi (Heuristic Scoring & FIFO):**
   Gıda israfını en aza indirmek amacıyla "İlk Bozulan İlk Tüketilir" (FEFO – *First Expired, First Out*) prensibi kullanılmıştır. Her yemeğin içerdiği en kısa raf ömürlü malzeme (`MIN(shelf_life_days)`) hesaplanır; gün numarasına göre raf ömrü uyumluluk puanı ($S_{\text{raf}}$) ve tekrar önleme cezası ($P_{\text{tekrar}}$) birleştirilerek her öğün için optimal yemek seçilir:
   $$\text{Skor}(m, d) = S_{\text{raf}}(m, d) - P_{\text{tekrar}}(m, d) + B_{\text{çeşitlilik}}(m, d)$$
4. **Veri Toplama ve Kümeleme (SQL Aggregation & Classification):**
   Sanal Buzdolabı ekranında aktif takvim kayıtları (`is_active = 1`) üzerinde `GROUP BY` ve `SUM(amount)` sorguları çalıştırılarak toplam malzeme ihtiyaçları dinamik biçimde hesaplanır ve raf ömrü eşiklerine göre 3 aciliyet sınıfına (1–3 gün, 4–10 gün, 10+ gün) ayrılır.

---

## 3. TARİHÇE

- **Mobil Uygulama Geliştirme ve React Native:** 2007–2008 yıllarında iOS ve Android ekosistemlerinin yaygınlaşmasıyla mobil yazılım geliştirme hızla büyümüştür. 2015 yılında Meta (Facebook) tarafından açık kaynak olarak yayınlanan **React Native**, JavaScript/React tabanlı tek kod tabanıyla hem Android hem iOS için yerel (native) performanslı mobil uygulamalar geliştirmeyi mümkün kılmıştır. **Expo** ekosistemi ise derleme, donanım erişimi ve test süreçlerini standartlaştırarak hızlı geliştirme ortamı sunmuştur.
- **SQLite Veritabanı:** 2000 yılında D. Richard Hipp tarafından C diliyle geliştirilen **SQLite**, sunucu gerektirmeyen (serverless), tek dosya tabanlı, ACID uyumlu en yaygın gömülü ilişkisel veritabanı motorudur. Android ve iOS işletim sistemlerinde yerleşik olarak bulunur.
- **Akıllı Beslenme ve Gıda İsrafı Yönetimi:** Birleşmiş Milletler Gıda ve Tarım Örgütü (FAO) verilerine göre küresel gıdanın yaklaşık üçte biri israf edilmektedir. 2010'lu yıllardan itibaren mobil cihazların yaygınlaşmasıyla kalori takibi, haftalık/aylık menü planlama ve sanal buzdolabı uygulamaları ev ekonomisi ile sürdürülebilir tüketimin önemli bir parçası haline gelmiştir.

---

## 4. TEMEL BİLGİLER

- **React Native & Expo:** Mobil arayüz bileşenlerini (`View`, `Text`, `FlatList`, `ScrollView`, `Modal`) yerel Android görünümlerine dönüştüren çapraz platform çerçevesidir.
- **expo-sqlite:** Expo uygulamalarında cihaz içi SQLite veritabanı açmak (`openDatabaseAsync`), tablo oluşturmak (`execAsync`), parametreli sorgu çalıştırmak (`runAsync`, `getAllAsync`, `getFirstAsync`) ve atomik işlem (`withTransactionAsync`) yürütmek için kullanılan resmi kütüphanedir.
- **React Navigation:** Mobil uygulamalarda ekranlar arası geçiş (`Native Stack Navigator`) ve alt sekme menüsü (`Bottom Tabs Navigator`) yönetimini sağlar.
- **Sanal Buzdolabı Kavramı:** Kullanıcının planladığı tüm aktif öğünlerin reçetelerindeki malzeme miktarlarını otomatik olarak toplayan ve raf ömrü önceliğine göre satın alma/tüketim sırasına dizen dijital envanter yaklaşımıdır.

---

## 5. EKLER

### EK-1: Varlık-İlişki Diyagramı (E-R Diagram)

```mermaid
erDiagram
    USERS ||--o{ USER_ALLERGENS : "sahiptir"
    USERS ||--o{ MEAL_PLANS : "planlar"
    USERS ||--o{ SHOPPING_CHECKS : "isaretler"
    MEALS ||--o{ MEAL_INGREDIENTS : "icerir"
    INGREDIENTS ||--o{ MEAL_INGREDIENTS : "kullanilir"
    MEALS ||--o{ MEAL_PLANS : "yer_alir"
    INGREDIENTS ||--o{ SHOPPING_CHECKS : "takip_edilir"

    USERS {
        int id PK
        string full_name
        string email UK
        string password
        int onboarding_completed
        string created_at
    }

    USER_ALLERGENS {
        int id PK
        int user_id FK
        string allergen_name
    }

    INGREDIENTS {
        int id PK
        string name UK
        string unit
        int shelf_life_days
    }

    MEALS {
        int id PK
        string name UK
        string meal_type
        string category
        string allergens
    }

    MEAL_INGREDIENTS {
        int id PK
        int meal_id FK
        int ingredient_id FK
        float amount
    }

    MEAL_PLANS {
        int id PK
        int user_id FK
        int day_number
        string meal_type
        int meal_id FK
        int is_active
    }

    SHOPPING_CHECKS {
        int id PK
        int user_id FK
        int ingredient_id FK
        int is_checked
    }
```

---

### EK-2: Uygulama Genel Akış Şeması (Flowchart)

```mermaid
flowchart TD
    A["Uygulama Başlatılır"] --> B["initDatabase(): SQLite Tabloları ve 50 Türk Yemeği Seed Data Kontrolü"]
    B --> C{"Kullanıcı Giriş Yaptı mı?"}
    C -- "Hayır" --> D["Giriş / Kayıt Ekranı (AuthScreen)"]
    D --> E{"Yeni Kayıt mı?"}
    E -- "Evet" --> F["Alerjen Formu (AllergenScreen - Onboarding)"]
    E -- "Hayır" --> G{"Onboarding Tamamlandı mı?"}
    G -- "Hayır" --> F
    G -- "Evet" --> H["30 Günlük Takvim Ana Ekranı (CalendarScreen)"]
    F --> I["Alerjenleri SQLite'a Kaydet ve 30 Günlük Takvimi Üret"]
    I --> H
    H --> J["Güne Tıkla -> Günlük Öğün Detayı (DayDetailScreen)"]
    J --> K["Öğün Kapat/Aç, Yemek Değiştir, Ekle veya Çıkar (SQLite Anlık Güncelleme)"]
    H --> L["Sanal Buzdolabı Sekmesi (VirtualFridgeScreen)"]
    L --> M["Aktif Takvim Malzemelerini SQL SUM ile Topla ve Raf Ömrüne Göre Grupla"]
    H --> N["Profil ve Ayarlar (ProfileScreen)"]
    N --> O["Alerjenleri Güncelle / Takvimi Yeniden Oluştur / Çıkış Yap"]
```

---

### EK-3: 30 Günlük Akıllı Takvim Algoritması (Sözde Kod / Pseudocode)

```text
ALGORİTMA AkilliTakvimOlustur(userId):
  1. userAllergens <- SQLITE_GET("user_allergens", userId)
  2. allMeals <- SQLITE_QUERY(meals JOIN meal_ingredients JOIN ingredients, MIN(shelf_life_days))
  3. safeMeals <- []
  4. HER meal İÇİN allMeals İÇERİSİNDE:
       EĞER (meal.allergens KESİŞİM userAllergens == BOŞ KÜME) İSE:
         safeMeals.EKLE(meal)
  5. safeMeals listesini kategorilere ayır (Kahvaltılık, Çorba, Balık, Beyaz Et, Kırmızı Et, Sebze, Pilav/Makarna)
  6. lastUsedDayMap <- {}
  7. planEntries <- []
  8. DÖNGÜ day = 1 .. 30:
       usedToday <- {}
       // Kahvaltı seçimi
       kahvalti <- EnIyiYemegiSec(KahvaltilikHavuzu, day, lastUsedDayMap, usedToday)
       planEntries.EKLE(day, "Kahvaltı", kahvalti)

       // Haftalık dengeye göre hedef ana yemek kategorilerini belirle
       (ogleKat, aksamKat) <- HaftalikHedefKategoriler(day)
       // Not: 1. Haftada Balık ve Beyaz Et ilk günlere önceliklendirilir

       // Öğle Yemeği: Çorba + Ana Yemek
       ogleCorba <- EnIyiYemegiSec(CorbaHavuzu, day, lastUsedDayMap, usedToday)
       ogleAna   <- EnIyiYemegiSec(ogleKat, day, lastUsedDayMap, usedToday)
       planEntries.EKLE(day, "Öğle", [ogleCorba, ogleAna])

       // Akşam Yemeği: Çorba + Ana Yemek + Pilav/Makarna
       aksamCorba <- EnIyiYemegiSec(CorbaHavuzu, day, lastUsedDayMap, usedToday)
       aksamAna   <- EnIyiYemegiSec(aksamKat, day, lastUsedDayMap, usedToday)
       aksamYan   <- EnIyiYemegiSec(PilavMakarnaHavuzu, day, lastUsedDayMap, usedToday)
       planEntries.EKLE(day, "Akşam", [aksamCorba, aksamAna, aksamYan])
  9. SQLITE_TRANSACTION:
       ESKİ meal_plans (userId) KAYITLARINI SİL
       planEntries KAYITLARINI meal_plans TABLOSUNA EKLE
  10. BİTİR

FONKSİYON EnIyiYemegiSec(havuz, day, lastUsedDayMap, usedToday):
  HER aday İÇİN havuz İÇERİSİNDE (usedToday hariç):
    puan <- RafOmruPuani(aday.min_shelf_life_days, day)
            // Gün 1-7: kısa raf ömürlü (1-5 gün) yüksek puan
            // Gün 8-15: orta raf ömürlü dengeli puan
            // Gün 16-30: uzun raf ömürlü (bakliyat/makarna/pilav) yüksek puan
    puan <- puan - TekrarCezasi(day - lastUsedDayMap[aday.id])
  EN YÜKSEK PUANLI ADAYI DÖNDÜR
```

---

### EK-4: Proje Klasör Yapısı ve Kodların Açıklaması

```text
akilli-yemek-takvimi/
├── App.js                          # Uygulama giriş noktası, veritabanı başlatma ve navigasyon yapısı
├── database/
│   ├── db.js                       # Tüm expo-sqlite sorguları, şema, seed, CRUD ve sanal buzdolabı toplama
│   └── seedData.js                 # 57 malzeme ve 50 Türk mutfağı yemeğinden oluşan başlangıç verisi
├── utils/
│   ├── mealPlanner.js              # Alerjen elemeli ve raf ömrü öncelikli 30 günlük takvim algoritması
│   ├── constants.js                # Alerjen listesi, öğün türleri, raf ömrü grupları ve miktar formatlayıcı
│   └── theme.js                    # Renk paleti, kategori rozet renkleri, boşluk ve gölge sabitleri
├── components/
│   ├── CustomButton.js             # Varyant destekli özel buton bileşeni
│   ├── AllergenChip.js             # Çoklu seçim (checkbox) alerjen kartı
│   ├── DayCard.js                  # Ana takvimdeki 30 günlük ızgara kartı
│   ├── MealCard.js                 # Gün içi yemek kartı (malzeme aç/kapa, Değiştir, Çıkar)
│   ├── MealPickerModal.js          # Alerjen güvenli arama & kategori filtreli yemek seçme modalı
│   └── FridgeItemRow.js            # Sanal buzdolabı tik atılabilir malzeme satırı
└── screens/
    ├── AuthScreen.js               # Kullanıcı Giriş / Kayıt ekranı (SQLite users)
    ├── AllergenScreen.js           # Onboarding ve Ayarlar için Alerjen Formu ekranı
    ├── CalendarScreen.js           # 30 günlük takvim ana ekranı ve haftalık filtreleme
    ├── DayDetailScreen.js          # Günlük Kahvaltı / Öğle / Akşam yönetimi (kapat, değiştir, ekle, çıkar)
    ├── VirtualFridgeScreen.js      # Raf ömrüne göre gruplanmış Sanal Buzdolabı ve Alışveriş Listesi
    ├── ProfileScreen.js            # Kullanıcı profili, istatistikler, alerjen düzenleme ve çıkış
    └── DatabaseViewerScreen.js     # Canlı SQLite veritabanı tablo ve kayıt görüntüleyici (SQLite Inspector)
```

#### Modül Açıklamaları

- **`database/db.js`:** Uygulamadaki tüm SQLite işlemlerini (`akilli_yemek_takvimi_v2.db`) tek merkezde toplar. `initDatabase()` fonksiyonu 7 ilişkisel tabloyu oluşturur ve tablo boşsa `seedInitialData()` ile Türk mutfağı başlangıç verilerini transaction içinde yükler. `getVirtualFridgeIngredients()` fonksiyonu aktif `meal_plans` kayıtlarını (`is_active = 1`) `meal_ingredients` ve `ingredients` tablolarıyla birleştirip `SUM(mi.amount)` sorgusuyla malzeme bazında toplar.
- **`utils/mealPlanner.js`:** Kullanıcının alerjen listesini dışlayarak 30 günlük menüyü üretir. `calculateShelfLifeScore()` fonksiyonu ayın ilk günlerinde kısa raf ömürlü gıdalara, son haftalarında ise uzun ömürlü kuru gıdalara öncelik verir.
- **`screens/DayDetailScreen.js`:** Kullanıcının seçtiği günün Kahvaltı, Öğle ve Akşam öğünlerini yönetmesini sağlar. Öğün kapatıldığında ilgili satırlarda `is_active = 0` güncellenir; yemek değiştirildiğinde `meal_id` güncellenir; yeni yemek eklendiğinde `meal_plans` tablosuna yeni kayıt eklenir.
- **`screens/VirtualFridgeScreen.js`:** SQLite'tan gelen toplam malzeme listesini `İlk 3 Gün Tüketilecekler / Acil`, `1. Hafta Alınacaklar` ve `Uzun Ömürlü Kuru Gıdalar` başlıkları altında gruplar; işaretlenen tikler `shopping_checks` tablosunda kalıcı olarak saklanır.
- **`screens/DatabaseViewerScreen.js`:** Sunum ve doğrulama amacıyla tüm 7 SQLite tablosunun sütun şemalarını (`PRAGMA table_info`), kayıt sayılarını ve canlı satırlarını uygulama içinden gerçek zamanlı görüntülemeyi sağlar.

---

### EK-5: Temel Kaynak Kodları (Özet Kod Örnekleri)

#### 5.1. İlişkisel SQLite Veritabanı Şeması (`database/db.js`)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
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
  allergens TEXT NOT NULL DEFAULT ''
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
  ingredient_id INTEGER NOT NULL,
  is_checked INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, ingredient_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
);
```

#### 5.2. Sanal Buzdolabı Toplama Sorgusu (`database/db.js`)

```sql
SELECT
  i.id AS ingredient_id,
  i.name,
  i.unit,
  i.shelf_life_days,
  SUM(mi.amount) AS total_amount,
  COUNT(DISTINCT mp.id) AS usage_count,
  MIN(mp.day_number) AS first_used_day,
  COALESCE(sc.is_checked, 0) AS is_checked
FROM meal_plans mp
INNER JOIN meal_ingredients mi ON mi.meal_id = mp.meal_id
INNER JOIN ingredients i ON i.id = mi.ingredient_id
LEFT JOIN shopping_checks sc
  ON sc.ingredient_id = i.id AND sc.user_id = mp.user_id
WHERE mp.user_id = ? AND mp.is_active = 1
GROUP BY i.id
ORDER BY i.shelf_life_days ASC, first_used_day ASC, i.name ASC;
```

#### 5.3. Raf Ömrü Öncelikli Puanlama Fonksiyonu (`utils/mealPlanner.js`)

```javascript
function calculateShelfLifeScore(meal, dayNumber) {
  const shelfLife = meal.min_shelf_life_days ?? 14;

  // Gün 1-3: Balık (2g), Tavuk/Kıyma (3g) gibi acil tüketilecekler en yüksek öncelik
  if (dayNumber <= 3) {
    if (shelfLife <= 2) return 55;
    if (shelfLife <= 3) return 45;
    if (shelfLife <= 5) return 30;
    if (shelfLife <= 7) return 15;
    return -15;
  }

  // Gün 4-7: Kısa raf ömürlü taze ürünler
  if (dayNumber <= 7) {
    if (shelfLife <= 3) return 40;
    if (shelfLife <= 5) return 35;
    if (shelfLife <= 7) return 25;
    if (shelfLife <= 14) return 10;
    return -10;
  }

  // Gün 8-15: Orta raf ömürlü dengeli geçiş
  if (dayNumber <= 15) {
    if (shelfLife >= 5 && shelfLife <= 21) return 25;
    if (shelfLife <= 4) return 15;
    return 10;
  }

  // Gün 16-22: Uzun ömürlü gıdalara geçiş
  if (dayNumber <= 22) {
    if (shelfLife >= 20) return 35;
    if (shelfLife >= 10) return 20;
    if (shelfLife >= 6) return 10;
    return 0;
  }

  // Gün 23-30: Kuru gıdalar (bakliyat, pirinç, makarna) maksimum öncelik
  if (shelfLife >= 60) return 55;
  if (shelfLife >= 18) return 40;
  if (shelfLife >= 8) return 18;
  return -5;
}
```

> *Not: Uygulamanın tüm kaynak kodları proje klasöründeki `App.js`, `database/`, `utils/`, `components/` ve `screens/` dizinlerinde eksiksiz olarak yer almaktadır.*

---

## 6. KURULUM VE ÇALIŞTIRMA

```bash
cd akilli-yemek-takvimi
npm install
npx expo start
```

Android cihazınızda **Expo Go** uygulamasını açıp terminalde oluşan QR kodu okutarak veya Android Emülatör üzerinde `a` tuşuna basarak uygulamayı çalıştırabilirsiniz.
