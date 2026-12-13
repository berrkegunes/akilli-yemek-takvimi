/**
 * Modern Tasarım Sistemi ve Tema Tokenları (utils/theme.js)
 * Zümrüt Yeşili & Ferah Beyaz palet + Plus Jakarta Sans modern tipografi.
 */

export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
};

export const COLORS = {
  // Ana marka renkleri (Modern Zümrüt & Orman Yeşili)
  primary: '#10B981',
  primaryDeep: '#059669',
  primaryDark: '#065F46',
  primaryForest: '#064E3B',
  primaryLight: '#ECFDF5',
  primarySoft: '#A7F3D0',
  primaryTint: '#D1FAE5',

  // Gradient durakları
  gradientPrimary: ['#065F46', '#059669', '#10B981'],
  gradientHero: ['#064E3B', '#047857', '#10B981'],
  gradientSoft: ['#ECFDF5', '#FFFFFF'],

  // İkincil vurgular
  accent: '#F59E0B',
  accentLight: '#FFFBEB',
  accentDark: '#B45309',

  // Arka plan ve yüzeyler
  background: '#F4F9F6',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF5F1',
  surfaceGlass: 'rgba(255, 255, 255, 0.88)',
  border: '#DCE9E2',
  borderLight: '#EBF3EE',

  // Metin renkleri
  textPrimary: '#0F1F18',
  textSecondary: '#4B6358',
  textMuted: '#7E968B',
  textInverse: '#FFFFFF',

  // Durum renkleri
  danger: '#E11D48',
  dangerLight: '#FFF1F2',
  dangerBorder: '#FECDD3',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  success: '#059669',
  successLight: '#ECFDF5',
  info: '#0284C7',
  infoLight: '#F0F9FF',

  // Yemek kategorisi rozet renkleri
  categories: {
    'Çorba': { bg: '#FFF7ED', text: '#C2410C' },
    'Beyaz Et': { bg: '#FEFCE8', text: '#A16207' },
    'Kırmızı Et': { bg: '#FFF1F2', text: '#BE123C' },
    'Balık': { bg: '#F0F9FF', text: '#0369A1' },
    'Sebze': { bg: '#ECFDF5', text: '#047857' },
    'Pilav/Makarna': { bg: '#F5F3FF', text: '#6D28D9' },
    'Kahvaltılık': { bg: '#FDF2F8', text: '#BE185D' },
  },

  // Raf ömrü aciliyet renkleri
  shelfLife: {
    urgent: { bg: '#FFF1F2', border: '#FECDD3', text: '#BE123C', badge: '#E11D48' },
    week1: { bg: '#FFFBEB', border: '#FDE68A', text: '#B45309', badge: '#D97706' },
    longTerm: { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857', badge: '#059669' },
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
};

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  md: {
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },
  lg: {
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
};
