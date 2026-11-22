// utils/theme.js
// Uygulama genelinde kullanılan renk paleti, alerjen listesi ve kategori renkleri

export const COLORS = {
  primary: '#10B981',        // Ana zümrüt yeşili
  primaryDark: '#059669',
  primaryLight: '#D1FAE5',
  background: '#F8FAFC',     // Temiz açık gri arka plan
  card: '#FFFFFF',
  text: '#0F172A',           // Koyu arduvaz metin
  textSecondary: '#64748B',
  border: '#E2E8F0',
  danger: '#EF4444',         // Acil raf ömrü / Silme işlemleri
  dangerLight: '#FEE2E2',
  warning: '#F59E0B',        // 1. hafta taze ürünler
  warningLight: '#FEF3C7',
  info: '#3B82F6',           // Orta/uzun ömürlü ürünler
  infoLight: '#DBEAFE',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
};

export const ALLERGEN_LIST = [
  { name: 'Glüten', icon: 'bread-slice', description: 'Buğday, ekmek, makarna, un' },
  { name: 'Süt Ürünleri', icon: 'water', description: 'Süt, yoğurt, peynir, tereyağı' },
  { name: 'Yumurta', icon: 'egg', description: 'Yumurta ve yumurtalı yemekler' },
  { name: 'Kuruyemiş', icon: 'nutrition', description: 'Ceviz, fındık, badem vb.' },
  { name: 'Deniz Ürünleri', icon: 'fish', description: 'Hamsi, somon, levrek vb.' },
  { name: 'Bakliyat', icon: 'leaf', description: 'Mercimek, nohut, kuru fasulye' },
  { name: 'Susam', icon: 'sparkles', description: 'Tahin, susamlı ürünler' },
];

export const CATEGORY_COLORS = {
  'Kahvaltılık': { bg: '#FEF3C7', text: '#B45309' },
  'Çorba': { bg: '#FFEDD5', text: '#C2410C' },
  'Balık': { bg: '#DBEAFE', text: '#1D4ED8' },
  'Beyaz Et': { bg: '#F3E8FF', text: '#7E22CE' },
  'Kırmızı Et': { bg: '#FEE2E2', text: '#B91C1C' },
  'Sebze': { bg: '#D1FAE5', text: '#047857' },
  'Pilav/Makarna': { bg: '#E2E8F0', text: '#334155' },
};

export const MEAL_TYPES = ['Kahvaltı', 'Öğle', 'Akşam'];