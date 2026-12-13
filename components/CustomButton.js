/**
 * Modern Özel Buton Bileşeni (components/CustomButton.js)
 * Primary varyantında zümrüt gradient, Plus Jakarta Sans tipografi ve yumuşak gölge kullanır.
 */

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';

export default function CustomButton({
  title,
  onPress,
  variant = 'primary',
  icon = null,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={onPress}
        disabled={isDisabled}
        style={[
          styles.primaryWrap,
          { opacity: isDisabled ? 0.58 : 1 },
          style,
        ]}
      >
        <LinearGradient
          colors={COLORS.gradientPrimary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBtn}
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.textInverse} />
          ) : (
            <View style={styles.content}>
              {icon ? (
                <Ionicons
                  name={icon}
                  size={19}
                  color={COLORS.textInverse}
                  style={styles.icon}
                />
              ) : null}
              <Text style={[styles.text, { color: COLORS.textInverse }, textStyle]}>
                {title}
              </Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const variantStyles = {
    secondary: {
      bg: COLORS.primaryLight,
      border: COLORS.primarySoft,
      text: COLORS.primaryDark,
    },
    outline: {
      bg: COLORS.surface,
      border: COLORS.border,
      text: COLORS.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: COLORS.textSecondary,
    },
    danger: {
      bg: COLORS.dangerLight,
      border: COLORS.dangerBorder,
      text: COLORS.danger,
    },
  };

  const current = variantStyles[variant] || variantStyles.secondary;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.button,
        {
          backgroundColor: current.bg,
          borderColor: current.border,
          opacity: isDisabled ? 0.58 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={current.text} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={current.text}
              style={styles.icon}
            />
          ) : null}
          <Text style={[styles.text, { color: current.text }, textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  primaryWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  gradientBtn: {
    minHeight: 52,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 50,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: SPACING.sm,
  },
  text: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    letterSpacing: 0.1,
  },
});
