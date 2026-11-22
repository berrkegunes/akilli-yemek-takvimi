// components/AllergenChip.js
// Çoklu seçim yapılabilen modern alerjen kartı

import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';

export default function AllergenChip({ item, selected, onToggle }) {
  return (
    <TouchableOpacity
      style={[styles.card, selected && styles.cardSelected]}
      onPress={() => onToggle(item.name)}
      activeOpacity={0.75}
    >
      <View style={styles.leftRow}>
        <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
          {selected && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.title, selected && styles.titleSelected]}>
            {item.name}
          </Text>
          <Text style={styles.desc}>{item.description}</Text>
        </View>
      </View>
      {selected && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Hariç Tutulur</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardSelected: {
    borderColor: COLORS.danger,
    backgroundColor: '#FFF5F5',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: '#FFFFFF',
  },
  checkboxSelected: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  titleSelected: {
    color: '#991B1B',
  },
  desc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badge: {
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  badgeText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '700',
  },
});