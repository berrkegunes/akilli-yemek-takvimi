/**
 * Çapraz Platform Uyarı / Onay Yardımcısı (utils/platformAlert.js)
 * Android/iOS üzerinde yerel Alert.alert kullanır;
 * Chrome (Web) üzerinde window.confirm / window.alert ile sorunsuz çalışır.
 */

import { Alert, Platform } from 'react-native';

export function showAlert(title, message = '', buttons = null) {
  if (Platform.OS !== 'web') {
    if (buttons) {
      Alert.alert(title, message, buttons);
    } else {
      Alert.alert(title, message);
    }
    return;
  }

  // Web (Chrome) uyumluluğu
  const text = message ? `${title}\n\n${message}` : title;
  if (!buttons || buttons.length <= 1) {
    window.alert(text);
    const singleAction = buttons?.[0]?.onPress;
    if (typeof singleAction === 'function') singleAction();
    return;
  }

  // İptal + Onay butonlu diyaloglar
  const cancelBtn = buttons.find((b) => b.style === 'cancel');
  const confirmBtn = buttons.find((b) => b.style !== 'cancel') || buttons[buttons.length - 1];
  const confirmed = window.confirm(text);
  if (confirmed) {
    if (typeof confirmBtn?.onPress === 'function') confirmBtn.onPress();
  } else {
    if (typeof cancelBtn?.onPress === 'function') cancelBtn.onPress();
  }
}
