# Akıllı Yemek Takvimi & Sanal Buzdolabı

React Native (Expo) ve SQLite ile geliştirilmiş; alerjen profili, sanal buzdolabı stok takibi ve kişiselleştirilmiş haftalık yemek planlama özelliklerine sahip mobil uygulamadır.

## Özellikler

- **Akıllı Haftalık Yemek Planlayıcı (`mealPlanner.js`):** Kullanıcının alerjenlerini, beslenme tercihlerini ve haftalık taze tercihlerini dikkate alarak otomatik günlük/haftalık öğün planı oluşturma ve öğün değiştirme (`MealPickerModal`).
- **Sanal Buzdolabı (`VirtualFridgeScreen`):** Evdeki malzemeleri ekleme, miktar/tüketim takibi ve eldeki malzemelere göre yemek önerileri alma.
- **Kişiselleştirilmiş Onboarding & Profil:** Alerjen seçimi (`AllergenScreen`, `AllergenChip`), kullanıcı kaydı/girişi (`AuthScreen`) ve profil ayarları.
- **Takvim & Gün Detayı:** Haftalık/günlük öğün kartları (`CalendarScreen`, `DayDetailScreen`, `DayCard`, `MealCard`).
- **Yerel SQLite Veritabanı & Görüntüleyici:** `expo-sqlite` ile tam çevrimdışı çalışma, zengin başlangıç veri seti (`seedData.js`) ve geliştirici için dahili veritabanı inceleme ekranı (`DatabaseViewerScreen`).

## Teknoloji Yığını

- **Mobil Framework:** React Native & Expo
- **Navigasyon:** React Navigation (Native Stack & Bottom Tabs)
- **Veritabanı:** Expo SQLite (`expo-sqlite`)
- **UI & İkonlar:** `@expo/vector-icons`, `expo-linear-gradient`, `@expo-google-fonts/plus-jakarta-sans`

## Kurulum ve Çalıştırma

```bash
npm install
npx expo start
```

QR kodu Expo Go uygulamasıyla tarayarak Android veya iOS cihazınızda çalıştırabilirsiniz.
